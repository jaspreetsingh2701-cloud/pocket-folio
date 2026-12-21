package com.pocketfolio.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.CalendarContract;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DeviceCalendar")
public class DeviceCalendarPlugin extends Plugin {
    @PluginMethod
    public void open(PluginCall call) {
        Long start = call.getLong("startsAt");
        Long end = call.getLong("endsAt");
        if (start == null || end == null || end <= start) {
            call.reject("Invalid event time");
            return;
        }

        // Let the user review and save the event without requesting calendar access.
        Intent intent = new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI)
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start.longValue())
            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end.longValue())
            .putExtra(CalendarContract.Events.TITLE, call.getString("title"))
            .putExtra(CalendarContract.Events.EVENT_LOCATION, call.getString("location"));
        try {
            getActivity().startActivity(intent);
            call.resolve();
        } catch (ActivityNotFoundException | SecurityException error) {
            call.reject("Calendar unavailable", error);
        }
    }
}
