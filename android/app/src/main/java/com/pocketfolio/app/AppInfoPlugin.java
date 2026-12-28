package com.pocketfolio.app;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AppInfo")
public class AppInfoPlugin extends Plugin {

    @PluginMethod
    public void getInfo(PluginCall call) {
        Context context = getContext();
        PackageManager manager = context.getPackageManager();
        String name = context.getPackageName();
        try {
            PackageInfo info = manager.getPackageInfo(name, 0);
            JSObject result = new JSObject();
            result.put("version", info.versionName);
            result.put("build", info.versionCode);
            result.put("updatedAt", info.lastUpdateTime);
            result.put("debug", (context.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
            result.put("playStore", "com.android.vending".equals(manager.getInstallerPackageName(name)));
            call.resolve(result);
        } catch (PackageManager.NameNotFoundException error) {
            call.reject("Could not read app information.");
        }
    }
}
