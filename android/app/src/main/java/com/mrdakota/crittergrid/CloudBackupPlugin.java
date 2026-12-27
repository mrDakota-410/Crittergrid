package com.mrdakota.crittergrid;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

@CapacitorPlugin(name = "CloudBackup")
public class CloudBackupPlugin extends Plugin {
    static final String PREFS_NAME = "critternine_cloud_backup";

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private void resolveValue(PluginCall call, String key) {
        if (key == null || key.isEmpty()) {
            call.reject("Missing key");
            return;
        }
        String value = prefs().getString(key, null);
        JSObject result = new JSObject();
        if (value == null) {
            result.put("value", JSONObject.NULL);
        } else {
            result.put("value", value);
        }
        call.resolve(result);
    }

    private void writeValue(PluginCall call) {
        String key = call.getString("key");
        String value = call.getString("value");
        if (key == null || key.isEmpty()) {
            call.reject("Missing key");
            return;
        }
        if (value == null) {
            call.reject("Missing value");
            return;
        }
        prefs().edit().putString(key, value).commit();
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }

    @PluginMethod
    public void read(PluginCall call) {
        resolveValue(call, call.getString("key"));
    }

    @PluginMethod
    public void write(PluginCall call) {
        writeValue(call);
    }

    @PluginMethod
    public void getItem(PluginCall call) {
        resolveValue(call, call.getString("key"));
    }

    @PluginMethod
    public void setItem(PluginCall call) {
        writeValue(call);
    }

    @PluginMethod
    public void removeItem(PluginCall call) {
        String key = call.getString("key");
        if (key == null || key.isEmpty()) {
            call.reject("Missing key");
            return;
        }
        prefs().edit().remove(key).commit();
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }

    @PluginMethod
    public void synchronize(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ok", true);
        call.resolve(result);
    }
}
