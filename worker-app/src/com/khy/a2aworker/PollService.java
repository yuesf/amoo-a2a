package com.khy.a2aworker;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;

/**
 * 前台服务：按固定间隔拉取 A2A 网关任务队列，取到任务就投递给 Amoo。
 * 这台机器会冻结「没有可见窗口」的进程，所以额外挂一个 1px 隐形悬浮窗保活。
 */
public class PollService extends Service {

    private static final String TAG = "A2AWorker";
    public static final String CH_ID = "a2a_worker";
    public static final String TASK_CH_ID = "a2a_task";
    public static final int NOTI_ID = 4101;
    public static final int TASK_NOTI_BASE = 5000;

    private volatile boolean alive = false;
    private Thread loop;
    private PowerManager.WakeLock wakeLock;
    private View overlay;
    private WindowManager wm;
    private int notiSeq = 0;
    private long lastBeat = 0;

    @Override
    public void onCreate() {
        super.onCreate();
        CtxHolder.init(this);
        createChannels();
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "a2a:worker");
        wakeLock.setReferenceCounted(false);
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "stop".equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        startForegroundCompat();
        addKeepAliveOverlay();
        if (!alive) startLoop();
        return START_STICKY;
    }

    // ---------- 保活：1px 隐形悬浮窗 ----------
    private void addKeepAliveOverlay() {
        if (overlay != null) return;
        try {
            int type = (Build.VERSION.SDK_INT >= 26)
                    ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                    : WindowManager.LayoutParams.TYPE_PHONE;
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.WRAP_CONTENT, type,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                    PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START;
            lp.x = 0;
            lp.y = 260;
            android.widget.TextView tv = new android.widget.TextView(this);
            tv.setText(" A2A ");
            tv.setTextSize(9);
            tv.setTextColor(0x99FFFFFF);
            tv.setBackgroundColor(0x33000000);
            overlay = tv;
            wm.addView(overlay, lp);
            Log.i(TAG, "overlay added");
            Prefs.log(this, "保活悬浮窗已挂载");
        } catch (Throwable t) {
            Log.w(TAG, "overlay failed: " + t);
            Prefs.log(this, "悬浮窗挂载失败（去设置里开「显示在其他应用上层」）：" + t.getMessage());
        }
    }

    private void removeKeepAliveOverlay() {
        if (overlay == null) return;
        try { wm.removeView(overlay); } catch (Throwable ignored) {}
        overlay = null;
    }

    // ---------- 轮询循环 ----------
    private void startLoop() {
        alive = true;
        try { wakeLock.acquire(); } catch (Throwable ignored) {}
        loop = new Thread(new Runnable() {
            @Override public void run() {
                Log.i(TAG, "loop start");
                while (alive) {
                    long t0 = System.currentTimeMillis();
                    try {
                        pollOnce();
                    } catch (Throwable t) {
                        Log.w(TAG, "poll error", t);
                    }
                    long wait = Math.max(1, Prefs.intervalSec(PollService.this)) * 1000L
                            - (System.currentTimeMillis() - t0);
                    if (wait < 200) wait = 200;
                    try { Thread.sleep(wait); } catch (InterruptedException e) { break; }
                    // 每 30 秒确认一次悬浮窗还在，掉了就补
                    if (System.currentTimeMillis() - lastBeat > 30000) {
                        lastBeat = System.currentTimeMillis();
                        if (overlay == null) addKeepAliveOverlay();
                    }
                }
                Log.i(TAG, "loop end");
            }
        }, "a2a-poll");
        loop.start();
    }

    private void pollOnce() {
        String base = Prefs.baseUrl(this);
        String key = Prefs.key(this);
        if (key.isEmpty()) { Prefs.log(this, "未配置密钥"); sleepQuiet(3000); return; }
        String worker = Prefs.workerId(this);

        String encWorker;
        try { encWorker = URLEncoder.encode(worker, "UTF-8"); } catch (Throwable e) { encWorker = worker; }
        String url = base + "/queue/pending?worker=" + encWorker + "&route=device&max=1";
        String body = httpGet(url, key);
        if (body == null) return;

        try {
            JSONObject root = new JSONObject(body);
            JSONArray tasks = root.optJSONArray("tasks");
            if (tasks == null || tasks.length() == 0) return;
            for (int i = 0; i < tasks.length(); i++) {
                JSONObject t = tasks.getJSONObject(i);
                handleTask(t.optString("id"), t.optString("text"));
            }
        } catch (Throwable t) {
            Log.w(TAG, "parse error", t);
        }
    }

    private void sleepQuiet(long ms) {
        try { Thread.sleep(ms); } catch (InterruptedException ignored) {}
    }

    private void handleTask(String taskId, String text) {
        Log.i(TAG, "task " + taskId);
        // 设备不空闲（对话页拉不起来）就先等，最多等 5 分钟
        boolean ready = false;
        for (int i = 0; i < 30 && alive; i++) {
            if (ensureChatReady()) { ready = true; break; }
            try { reportResult(taskId, "working", "设备正忙，等待空闲后投递（第 " + (i + 1) + " 次重试）"); } catch (Throwable ignored) {}
            Prefs.log(this, "设备忙，等待重试 " + taskId);
            sleepQuiet(10000);
        }
        if (!ready) {
            try { reportResult(taskId, "failed", "设备长时间不可用，未投递"); } catch (Throwable ignored) {}
            Prefs.log(this, "设备长时间忙，放弃 " + taskId);
            return;
        }

        boolean ok = dispatchToAmoo(text);
        boolean auto = Prefs.autoSend(this);
        if (!ok) {
            try { reportResult(taskId, "failed", "投递失败：设备上没有可用的 Amoo 入口。"); } catch (Throwable ignored) {}
            Prefs.log(this, "投递失败 " + taskId);
            notifySimple("投递失败", "设备上没有可用的 Amoo 入口");
            return;
        }

        if (auto && ChatReaderService.ready()) {
            // 已发出，等无障碍读出答案再回传
            try { reportResult(taskId, "working", "已发送到 Amoo，等待回复"); } catch (Throwable ignored) {}
            Prefs.log(this, "已发送，等答案 " + taskId);
            ChatReaderService.get().arm(taskId, text);
        } else {
            String state = auto ? "completed" : "input-required";
            String note = auto ? ("已发送到 Amoo（未开无障碍，结果未回传）。任务：" + brief(text))
                               : ("已填入输入框，等待点发送。任务：" + brief(text));
            try { reportResult(taskId, state, note); } catch (Throwable ignored) {}
            Prefs.log(this, "已投递 " + taskId + (auto ? "（无无障碍）" : "（待点发送）"));
        }
    }

    private String brief(String s) {
        if (s == null) return "";
        return s.length() > 30 ? s.substring(0, 30) + "…" : s;
    }

    private boolean dispatchToAmoo(String text) {
        if (Prefs.autoSend(this)) {
            // 路一（分屏）：保持自身前台，不去开对话页，也不退后台
            if (!Prefs.keepForeground(this)) {
                shareToAmoo(text);
                sleepQuiet(2500);
            }
            // 2) 再广播直发，消息自动进对话
            boolean ok = broadcastToAmoo(text);
            if (ok) return true;
            Log.w(TAG, "broadcast failed, keep share prefill");
            return true;
        }
        return shareToAmoo(text);
    }

    /** 广播直接发送：CARD_SEND_TEXT + extra_auto_send，实测会直接进对话并触发执行 */
    private boolean broadcastToAmoo(String text) {
        try {
            Intent i = new Intent("com.stepos.ailauncher.action.CARD_SEND_TEXT");
            i.setComponent(new ComponentName("com.stepos.ailauncher",
                    "com.stepos.ailauncher.chat.wake.StartBroadcastReceiver"));
            i.putExtra("card_text", text);
            i.putExtra("extra_auto_send", true);
            sendBroadcast(i);
            Log.i(TAG, "broadcast CARD_SEND_TEXT sent, len=" + text.length());
            bringChatToFront();
            return true;
        } catch (Throwable t) {
            Log.w(TAG, "broadcast failed", t);
            return false;
        }
    }

    /** 把 Amoo 对话页拉到前台，否则无障碍读不到回复（仅打开界面，不点击） */
    private void bringChatToFront() {
        try {
            // 路一：保持自身前台（分屏），不再退后台，也不强拉对话页
            Log.i(TAG, "keep foreground (split-screen mode)");
        } catch (Throwable t) {
            Log.w(TAG, "bringChat failed", t);
        }
    }

    /** 让对话页可用：可见就直接过，不可见就退到后台并 WAKE_UP，再复查 */
    private boolean ensureChatReady() {
        if (ChatReaderService.chatVisible()) return true;
        MainActivity.hideIfVisible();
        sleepQuiet(600);
        try {
            Intent c = new Intent("com.stepos.ailauncher.action.WAKE_UP");
            c.setPackage("com.stepos.ailauncher");
            sendBroadcast(c);
        } catch (Throwable ignored) {}
        sleepQuiet(1800);
        return ChatReaderService.chatVisible();
    }

    private boolean shareToAmoo(String text) {
        try {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.setComponent(new ComponentName("com.stepos.ailauncher",
                    "com.stepos.ailauncher.chat.activity.ShareActivity"));
            i.putExtra(Intent.EXTRA_TEXT, text);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(i);
            Log.i(TAG, "dispatched to ShareActivity");
            return true;
        } catch (Throwable t) {
            Log.w(TAG, "dispatch failed", t);
            Prefs.log(this, "唤起失败：" + t.getMessage());
            return false;
        }
    }

    /** 由 ChatReaderService 调用：把读到的答案写回网关 */
    public static void onAnswer(String taskId, boolean ok, String answer) {
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    org.json.JSONObject p = new org.json.JSONObject();
                    p.put("task_id", taskId);
                    if (ok) {
                        p.put("state", "completed");
                        p.put("text", answer);
                    } else {
                        p.put("state", "failed");
                        p.put("text", answer == null ? "未取到回复" : answer);
                    }
                    java.net.HttpURLConnection c = (java.net.HttpURLConnection)
                            new java.net.URL(Prefs.baseUrl(CtxHolder.get()) + "/queue/result").openConnection();
                    c.setRequestMethod("POST");
                    c.setDoOutput(true);
                    c.setConnectTimeout(8000);
                    c.setReadTimeout(12000);
                    c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                    c.setRequestProperty("Authorization", "Bearer " + Prefs.key(CtxHolder.get()));
                    java.io.OutputStream os = c.getOutputStream();
                    os.write(p.toString().getBytes("UTF-8"));
                    os.flush(); os.close();
                    c.getResponseCode();
                    c.disconnect();
                } catch (Throwable t) {
                    android.util.Log.w("A2AWorker", "onAnswer post failed", t);
                }
            }
        }).start();
    }

    private void reportResult(String taskId, String state, String text) throws Exception {
        JSONObject p = new JSONObject();
        p.put("task_id", taskId);
        p.put("state", state);
        p.put("text", text);
        httpPost(Prefs.baseUrl(this) + "/queue/result", Prefs.key(this), p.toString());
    }

    // ---------- HTTP ----------
    private String httpGet(String urlStr, String key) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(urlStr).openConnection();
            c.setRequestMethod("GET");
            c.setConnectTimeout(8000);
            c.setReadTimeout(12000);
            c.setRequestProperty("Authorization", "Bearer " + key);
            int code = c.getResponseCode();
            if (code != 200) { Prefs.log(this, "取件 HTTP " + code); return null; }
            return readAll(c.getInputStream());
        } catch (Throwable e) {
            Log.w(TAG, "net: " + e);
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private void httpPost(String urlStr, String key, String json) throws Exception {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(urlStr).openConnection();
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setConnectTimeout(8000);
            c.setReadTimeout(12000);
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            c.setRequestProperty("Authorization", "Bearer " + key);
            OutputStream os = c.getOutputStream();
            os.write(json.getBytes("UTF-8"));
            os.flush();
            os.close();
            int code = c.getResponseCode();
            if (code >= 400) Prefs.log(this, "回执 HTTP " + code);
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private String readAll(InputStream in) throws Exception {
        BufferedReader r = new BufferedReader(new InputStreamReader(in, "UTF-8"));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = r.readLine()) != null) sb.append(line);
        r.close();
        return sb.toString();
    }

    // ---------- 通知 ----------
    private void startForegroundCompat() {
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, pendingFlags());
        Intent pause = new Intent(this, ActionReceiver.class).setAction(ActionReceiver.ACT_PAUSE);
        PendingIntent pausePi = PendingIntent.getBroadcast(this, 1, pause, pendingFlags());

        Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                ? new Notification.Builder(this, CH_ID) : new Notification.Builder(this);
        b.setContentTitle("A2A 任务 · 运行中")
                .setContentText("每 " + Prefs.intervalSec(this) + " 秒拉取一次任务")
                .setSmallIcon(android.R.drawable.stat_notify_sync)
                .setOngoing(true)
                .setContentIntent(pi)
                .addAction(new Notification.Action.Builder(null, "暂停", pausePi).build());
        Notification n = b.build();
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTI_ID, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTI_ID, n);
        }
        Prefs.get(this).edit().putBoolean("running", true).apply();
    }

    private int pendingFlags() {
        int f = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) f |= PendingIntent.FLAG_IMMUTABLE;
        return f;
    }

    private void createChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel c1 = new NotificationChannel(CH_ID, "拉取服务", NotificationManager.IMPORTANCE_LOW);
        c1.setShowBadge(false);
        nm.createNotificationChannel(c1);
        NotificationChannel c2 = new NotificationChannel(TASK_CH_ID, "待发送任务", NotificationManager.IMPORTANCE_HIGH);
        c2.setShowBadge(true);
        nm.createNotificationChannel(c2);
    }

    private void notifyTask(String text) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 20 + (notiSeq % 50), open, pendingFlags());
        Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                ? new Notification.Builder(this, TASK_CH_ID) : new Notification.Builder(this);
        b.setContentTitle("任务已填入，点一下发送")
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setSmallIcon(android.R.drawable.stat_notify_chat)
                .setAutoCancel(true)
                .setContentIntent(pi);
        nm.notify(TASK_NOTI_BASE + (notiSeq++ % 50), b.build());
    }

    private void notifySimple(String title, String text) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                ? new Notification.Builder(this, TASK_CH_ID) : new Notification.Builder(this);
        b.setContentTitle(title).setContentText(text)
                .setSmallIcon(android.R.drawable.stat_notify_error)
                .setAutoCancel(true);
        nm.notify(TASK_NOTI_BASE + (notiSeq++ % 50), b.build());
    }

    @Override
    public void onDestroy() {
        alive = false;
        // 注意：不在这里清 running 标记，否则覆盖安装/被系统杀掉后就无法自恢复
        removeKeepAliveOverlay();
        try { if (wakeLock != null && wakeLock.isHeld()) wakeLock.release(); } catch (Throwable ignored) {}
        if (loop != null) loop.interrupt();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
