package com.khy.a2aworker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 通知栏的暂停/恢复 */
public class ActionReceiver extends BroadcastReceiver {
    public static final String ACT_PAUSE = "com.khy.a2aworker.PAUSE";
    public static final String ACT_RESUME = "com.khy.a2aworker.RESUME";

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i == null ? "" : i.getAction();
        if (ACT_PAUSE.equals(a)) {
            Prefs.get(c).edit().putBoolean("running", false).apply();
            c.stopService(new Intent(c, PollService.class));
            Prefs.log(c, "已暂停（通知栏）");
        } else if (ACT_RESUME.equals(a)) {
            Intent s = new Intent(c, PollService.class);
            if (android.os.Build.VERSION.SDK_INT >= 26) c.startForegroundService(s);
            else c.startService(s);
            Prefs.log(c, "已恢复（通知栏）");
        }
    }
}
