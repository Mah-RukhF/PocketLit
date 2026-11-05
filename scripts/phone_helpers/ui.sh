#!/bin/zsh
# dump visible UI text with bounds and checked state
adb shell uiautomator dump /sdcard/ui.xml >/dev/null && adb shell cat /sdcard/ui.xml | grep -oE '<node [^>]*>' | grep -E 'text="[^"]+"|checked="true"' | sed -E 's/.*text="([^"]*)".*checked="([a-z]+)".*bounds="([^"]+)".*/\1 | chk=\2 | \3/'
