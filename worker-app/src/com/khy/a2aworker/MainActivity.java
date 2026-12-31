package com.khy.a2aworker;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/** 唯一界面：配置网关、启停服务、看日志 */
public class MainActivity extends Activity {

    private static java.lang.ref.WeakReference<MainActivity> inst;

    /** 供服务调用：把自己的界面退到后台，让 Amoo 能拿到前台 */
    public static void hideIfVisible() {
        MainActivity a = inst == null ? null : inst.get();
        if (a == null) return;
        a.runOnUiThread(new Runnable() {
            @Override public void run() {
                try { a.moveTaskToBack(true); } catch (Throwable ignored) {}
            }
        });
    }

    private EditText etUrl, etKey, etInterval;
    private TextView tvLog, tvStatus;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        inst = new java.lang.ref.WeakReference<>(this);

        ScrollView scroll = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int p = dp(16);
        root.setPadding(p, p, p, p);
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText("A2A 任务");
        title.setTextSize(22);
        root.addView(title);

        tvStatus = new TextView(this);
        tvStatus.setTextSize(13);
        tvStatus.setPadding(0, dp(6), 0, dp(12));
        root.addView(tvStatus);

        root.addView(label("网关地址"));
        etUrl = input(Prefs.baseUrl(this), InputType.TYPE_TEXT_VARIATION_URI);
        root.addView(etUrl);

        root.addView(label("密钥"));
        etKey = input(Prefs.key(this), InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        root.addView(etKey);

        root.addView(label("轮询间隔（秒）"));
        etInterval = input(String.valueOf(Prefs.intervalSec(this)), InputType.TYPE_CLASS_NUMBER);
        root.addView(etInterval);

        final android.widget.CheckBox cbAuto = new android.widget.CheckBox(this);
        cbAuto.setText("自动发送（广播直发，实测可用）");
        cbAuto.setChecked(Prefs.autoSend(this));
        cbAuto.setPadding(0, dp(10), 0, 0);
        cbAuto.setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {
            @Override public void onCheckedChanged(android.widget.CompoundButton b, boolean checked) {
                Prefs.get(MainActivity.this).edit().putBoolean("auto_send", checked).apply();
            }
        });
        root.addView(cbAuto);

        final android.widget.CheckBox cbKeep = new android.widget.CheckBox(this);
        cbKeep.setText("路一：保持前台（需与 Amoo 分屏）");
        cbKeep.setChecked(Prefs.keepForeground(this));
        cbKeep.setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {
            @Override public void onCheckedChanged(android.widget.CompoundButton b, boolean checked) {
                Prefs.get(MainActivity.this).edit().putBoolean("keep_foreground", checked).apply();
            }
        });
        root.addView(cbKeep);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setPadding(0, dp(14), 0, dp(6));

        Button start = new Button(this);
        start.setText("保存并启动");
        start.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { saveAndStart(); }
        });
        row.addView(start, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        Button stop = new Button(this);
        stop.setText("停止");
        stop.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                Prefs.get(MainActivity.this).edit().putBoolean("running", false).apply();
                stopService(new Intent(MainActivity.this, PollService.class));
                refresh();
            }
        });
        row.addView(stop, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(row);

        LinearLayout row2 = new LinearLayout(this);
        row2.setOrientation(LinearLayout.HORIZONTAL);

        Button batt = new Button(this);
        batt.setText("加电池白名单");
        batt.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    i.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Throwable t) { toast("打不开设置页"); }
            }
        });
        row2.addView(batt, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        Button overlay = new Button(this);
        overlay.setText("开悬浮窗权限");
        overlay.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:" + getPackageName())));
                } catch (Throwable t) { toast("打不开设置页"); }
            }
        });
        row2.addView(overlay, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        root.addView(row2);

        Button acc = new Button(this);
        acc.setText("开无障碍（回传结果）");
        acc.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS));
                    toast("找到「A2A 任务」并开启");
                } catch (Throwable t) { toast("打不开设置页"); }
            }
        });
        root.addView(acc);

        root.addView(label("运行日志"));
        tvLog = new TextView(this);
        tvLog.setTextSize(12);
        tvLog.setText(Prefs.logText(this));
        tvLog.setPadding(0, dp(4), 0, dp(24));
        root.addView(tvLog);

        setContentView(scroll);

        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
        autoResume();
    }

    /** 上次是运行状态就自动恢复服务（升级/重装后不用手动点） */
    private void autoResume() {
        // 只要配过密钥就恢复服务（自愈：覆盖安装/被系统杀掉后打开 App 即恢复）
        if (Prefs.key(this).isEmpty()) return;
        Intent s = new Intent(this, PollService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(s); else startService(s);
    }

    private void saveAndStart() {
        String url = etUrl.getText().toString().trim();
        String key = etKey.getText().toString().trim();
        int interval = 3;
        try { interval = Integer.parseInt(etInterval.getText().toString().trim()); } catch (Throwable ignored) {}
        if (interval < 1) interval = 1;
        if (interval > 60) interval = 60;
        if (url.isEmpty() || key.isEmpty()) { toast("地址和密钥都要填"); return; }

        Prefs.get(this).edit()
                .putString("base_url", url)
                .putString("key", key)
                .putInt("interval", interval)
                .putBoolean("running", true)
                .apply();

        Intent s = new Intent(this, PollService.class);
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(s); else startService(s);
        toast("已启动，每 " + interval + " 秒拉一次");
        refresh();
    }

    private void refresh() {
        tvStatus.setText(Prefs.running(this)
                ? "状态：运行中 · 设备号 " + Prefs.workerId(this)
                : "状态：已停止");
        tvLog.setText(Prefs.logText(this));
    }

    @Override
    protected void onDestroy() {
        if (inst != null && inst.get() == this) inst = null;
        super.onDestroy();
    }

    @Override
    protected void onResume() {
        super.onResume();
        refresh();
    }

    private TextView label(String s) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(13);
        t.setPadding(0, dp(10), 0, dp(4));
        return t;
    }

    private EditText input(String v, int type) {
        EditText e = new EditText(this);
        e.setText(v);
        e.setInputType(type);
        e.setSingleLine(true);
        e.setGravity(Gravity.START);
        return e;
    }

    private int dp(int v) {
        return (int) (v * getResources().getDisplayMetrics().density);
    }

    private void toast(String s) {
        Toast.makeText(this, s, Toast.LENGTH_SHORT).show();
    }
}
