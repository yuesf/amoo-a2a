package com.khy.a2aworker;

import android.content.Context;

/** 静态持有 ApplicationContext，供静态回调使用 */
public class CtxHolder {
    private static Context ctx;

    public static void init(Context c) { ctx = c.getApplicationContext(); }

    public static Context get() { return ctx; }
}
