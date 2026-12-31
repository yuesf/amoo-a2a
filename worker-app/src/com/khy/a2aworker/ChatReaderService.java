package com.khy.a2aworker;

import android.accessibilityservice.AccessibilityService;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.ArrayList;
import java.util.List;

/**
 * 只读的无障碍服务：读取 Amoo 对话页的文本，把助手回复取回来。
 * 不执行任何点击/输入动作，只 getRootInActiveWindow() 读节点文本。
 */
public class ChatReaderService extends AccessibilityService {

    private static final String TAG = "A2AReader";
    private static ChatReaderService instance;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private String watchingTaskId;
    private String watchingPrompt;
    private String lastAnswer = "";
    private int stableCount = 0;
    private long deadline = 0;
    private boolean polling = false;

    public static ChatReaderService get() { return instance; }
    public static boolean ready() { return instance != null; }

    @Override
    protected void onServiceConnected() {
        instance = this;
        Log.i(TAG, "accessibility connected");
        Prefs.log(this, "无障碍已连接，可回传结果");
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) { /* 用轮询，不用事件 */ }

    @Override
    public void onInterrupt() { }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
    }

    /** Amoo 对话窗口是否真的在场（前台且已渲染） */
    public static boolean chatVisible() {
        ChatReaderService me = instance;
        if (me == null) return false;
        try {
            java.util.List<android.view.accessibility.AccessibilityWindowInfo> ws = me.getWindows();
            if (ws == null) return false;
            for (android.view.accessibility.AccessibilityWindowInfo w : ws) {
                AccessibilityNodeInfo r = w.getRoot();
                if (r == null) continue;
                CharSequence pk = r.getPackageName();
                if (pk != null && "com.stepos.ailauncher".equals(pk.toString())) return true;
            }
        } catch (Throwable ignored) {}
        return false;
    }

    /** 开始盯某个任务的答案 */
    public void arm(String taskId, String prompt) {
        watchingTaskId = taskId;
        watchingPrompt = prompt == null ? "" : prompt.trim();
        lastAnswer = "";
        stableCount = 0;
        deadline = System.currentTimeMillis() + 90000L;
        Log.i(TAG, "arm task=" + taskId);
        if (!polling) {
            polling = true;
            handler.postDelayed(tick, 1500);
        }
    }

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            try {
                if (watchingTaskId == null) { polling = false; return; }
                if (System.currentTimeMillis() > deadline) {
                    finish(false, "读取超时，未取到回复");
                    return;
                }
                String ans = extractAnswer();
                if (ans != null && ans.length() > 0) {
                    if (ans.equals(lastAnswer)) {
                        stableCount++;
                        if (stableCount >= 2) {   // 连续约 4 秒没变化，认为回复结束
                            finish(true, ans);
                            return;
                        }
                    } else {
                        lastAnswer = ans;
                        stableCount = 0;
                    }
                }
            } catch (Throwable t) {
                Log.w(TAG, "tick error", t);
            }
            handler.postDelayed(this, 2000);
        }
    };

    private void finish(boolean ok, String text) {
        String tid = watchingTaskId;
        watchingTaskId = null;
        polling = false;
        if (tid == null) return;
        Log.i(TAG, "answer " + (ok ? "ok" : "timeout") + " len=" + (text == null ? 0 : text.length()));
        PollService.onAnswer(tid, ok, text);
    }

    /** 把当前界面的文本拼起来，截取「我们发出去的那句话」之后的内容 */
    private String extractAnswer() {
        AccessibilityNodeInfo root = pickRoot();
        if (root == null) {
            Log.i(TAG, "no root (windows empty)");
            return null;
        }
        List<String> texts = new ArrayList<>();
        collect(root, texts, 0);

        String prompt = watchingPrompt;
        int cut = -1;
        if (!prompt.isEmpty()) {
            for (int i = 0; i < texts.size(); i++) {
                String t = texts.get(i);
                if (t != null && t.contains(prompt)) { cut = i; }
            }
        }
        if (cut < 0) {
            Log.i(TAG, "prompt not found | pk=" + lastPkg + " | nodes=" + texts.size()
                    + " | sample=" + sample(texts));
            return null;
        }

        StringBuilder sb = new StringBuilder();
        for (int i = cut + 1; i < texts.size(); i++) {
            String t = texts.get(i);
            if (t == null) continue;
            t = t.trim();
            if (t.isEmpty()) continue;
            if (t.equals(prompt)) continue;
            if (sb.indexOf(t) >= 0) continue;
            sb.append(t).append('\n');
        }
        return sb.toString().trim();
    }

    /** 优先取 Amoo 对话窗口的根节点，退而求其次用活动窗口 */
    private String lastPkg = "?";

    private String sample(List<String> texts) {
        StringBuilder sb = new StringBuilder();
        int n = Math.min(texts.size(), 6);
        for (int i = 0; i < n; i++) {
            String t = texts.get(i);
            if (t == null) continue;
            t = t.trim().replace("\n", " ");
            if (t.length() > 24) t = t.substring(0, 24);
            sb.append('[').append(t).append(']');
        }
        return sb.toString();
    }

    private AccessibilityNodeInfo pickRoot() {
        try {
            java.util.List<android.view.accessibility.AccessibilityWindowInfo> ws = getWindows();
            if (ws != null) {
                for (android.view.accessibility.AccessibilityWindowInfo w : ws) {
                    AccessibilityNodeInfo r = w.getRoot();
                    if (r == null) continue;
                    CharSequence pk = r.getPackageName();
                    if (pk != null && "com.stepos.ailauncher".equals(pk.toString())) {
                        lastPkg = "ailauncher";
                        return r;
                    }
                }
            }
        } catch (Throwable e) {
            Log.w(TAG, "getWindows failed", e);
        }
        return getRootInActiveWindow();
    }

    private void collect(AccessibilityNodeInfo node, List<String> out, int depth) {
        if (node == null || depth > 40) return;
        CharSequence t = node.getText();
        if (t != null && t.length() > 0) out.add(t.toString());
        CharSequence d = node.getContentDescription();
        if (d != null && d.length() > 0) out.add(d.toString());
        int n = node.getChildCount();
        for (int i = 0; i < n; i++) {
            AccessibilityNodeInfo c = node.getChild(i);
            if (c != null) { collect(c, out, depth + 1); c.recycle(); }
        }
    }
}
