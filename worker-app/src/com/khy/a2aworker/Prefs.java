package com.khy.a2aworker;

import android.content.Context;
import android.content.SharedPreferences;

/** 全局配置：网关地址、密钥、轮询间隔、是否自动投递 */
public class Prefs {
    private static final String NAME = "a2a";

    public static SharedPreferences get(Context c) {
        return c.getSharedPreferences(NAME, Context.MODE_PRIVATE);
    }

    public static String baseUrl(Context c) {
        // 默认不内置任何主机地址，首次使用需在应用内填写网关地址
        return get(c).getString("base_url", "");
    }

    public static String key(Context c) {
        return get(c).getString("key", "");
    }

    public static int intervalSec(Context c) {
        return get(c).getInt("interval", 3);
    }

    public static boolean autoDispatch(Context c) {
        return get(c).getBoolean("auto_dispatch", true);
    }

    public static boolean autoSend(Context c) {
        return get(c).getBoolean("auto_send", true);
    }

    public static boolean keepForeground(Context c) {
        return get(c).getBoolean("keep_foreground", false);
    }

    public static boolean running(Context c) {
        return get(c).getBoolean("running", false);
    }

    public static String workerId(Context c) {
        String w = get(c).getString("worker_id", null);
        if (w == null) {
            w = "phone-" + Long.toHexString(System.currentTimeMillis() % 100000);
            get(c).edit().putString("worker_id", w).apply();
        }
        return w;
    }

    public static void log(Context c, String line) {
        String old = get(c).getString("log", "");
        String ts = new java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.CHINA)
                .format(new java.util.Date());
        String merged = ts + "  " + line + "\n" + old;
        if (merged.length() > 4000) merged = merged.substring(0, 4000);
        get(c).edit().putString("log", merged).apply();
    }

    public static String logText(Context c) {
        return get(c).getString("log", "");
    }
}
