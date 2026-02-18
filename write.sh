#!/bin/bash

# Get the WiFi device name
WIFI_DEVICE=$(networksetup -listallhardwareports | awk '/Wi-Fi/{getline; print $2}')

echo "Turning off WiFi..."
networksetup -setairportpower "$WIFI_DEVICE" off

echo "WiFi is OFF. Opening your writing app..."
open "$(dirname "$0")/index.html"

echo ""
echo "Press Enter when you're done writing to turn WiFi back on."
read -r

echo "Turning WiFi back on..."
networksetup -setairportpower "$WIFI_DEVICE" on
echo "WiFi is back on. Nice writing session!"
