/**************************************************************************************************
*
* ADOBE SYSTEMS INCORPORATED
* Copyright 2013 Adobe Systems Incorporated
* All Rights Reserved.
*
* NOTICE:  Adobe permits you to use, modify, and distribute this file in accordance with the
* terms of the Adobe license agreement accompanying it.  If you have received this file from a
* source other than Adobe, then your use, modification, or distribution of it requires the prior
* written permission of Adobe.
*
**************************************************************************************************/

/** CSInterface - v9.4.0 (trimmed) */

function Version(major, minor, micro, special) {
    this.major = major; this.minor = minor; this.micro = micro; this.special = special;
}
Version.MAX_NUM = 999999999;
Version.MIN_NUM = -999999999;

function VersionBound(version, isInclusive) { this.version = version; this.isInclusive = isInclusive; }
function VersionRange(lowerBound, upperBound) { this.lowerBound = lowerBound; this.upperBound = upperBound; }
function Runtime(name, versionRange) { this.name = name; this.versionRange = versionRange; }

function Extension(id, name, mainPath, basePath, availableOffline, extensionData, dispatchInfo, isAutoVisible, isPluginExtension) {
    this.id = id; this.name = name; this.mainPath = mainPath; this.basePath = basePath;
    this.availableOffline = availableOffline; this.extensionData = extensionData;
    this.dispatchInfo = dispatchInfo; this.isAutoVisible = isAutoVisible; this.isPluginExtension = isPluginExtension;
}

function CSEvent(type, scope, appId, extensionId) {
    this.type = type; this.scope = scope; this.appId = appId; this.extensionId = extensionId;
    this.data = ""; }

function SystemPath() {}
SystemPath.USER_DATA = "userData";
SystemPath.COMMON_FILES = "commonFiles";
SystemPath.MY_DOCUMENTS = "myDocuments";
SystemPath.APPLICATION = "application";
SystemPath.EXTENSION = "extension";
SystemPath.HOST_APPLICATION = "hostApplication";

function ColorType() {}
ColorType.RGB = "rgb";
ColorType.MONOCHROME = "monochrome";
ColorType.NONE = "none";

function RGBColor(red, green, blue, alpha) { this.red = red; this.green = green; this.blue = blue; this.alpha = alpha; }
function UIColor(type, antialiasLevel, color) { this.type = type; this.antialiasLevel = antialiasLevel; this.color = color; }
function AppSkinInfo(baseFontFamily, baseFontSize, appBarBackgroundColor, panelBackgroundColor, appBarBackgroundColorSRGB, panelBackgroundColorSRGB, systemHighlightColor) {
    this.baseFontFamily = baseFontFamily; this.baseFontSize = baseFontSize;
    this.appBarBackgroundColor = appBarBackgroundColor; this.panelBackgroundColor = panelBackgroundColor;
    this.appBarBackgroundColorSRGB = appBarBackgroundColorSRGB; this.panelBackgroundColorSRGB = panelBackgroundColorSRGB;
    this.systemHighlightColor = systemHighlightColor;
}
function HostEnvironment(appName, appVersion, appLocale, appUILocale, appId, isAppOnline, appSkinInfo) {
    this.appName = appName; this.appVersion = appVersion; this.appLocale = appLocale;
    this.appUILocale = appUILocale; this.appId = appId; this.isAppOnline = isAppOnline; this.appSkinInfo = appSkinInfo;
}
function HostCapabilities(EXTENDED_PANEL_MENU, EXTENDED_PANEL_ICONS, DELEGATE_APE_ENGINE, SUPPORT_HTML_EXTENSIONS, DISABLE_FLASH_EXTENSIONS) {
    this.EXTENDED_PANEL_MENU = EXTENDED_PANEL_MENU; this.EXTENDED_PANEL_ICONS = EXTENDED_PANEL_ICONS;
    this.DELEGATE_APE_ENGINE = DELEGATE_APE_ENGINE; this.SUPPORT_HTML_EXTENSIONS = SUPPORT_HTML_EXTENSIONS;
    this.DISABLE_FLASH_EXTENSIONS = DISABLE_FLASH_EXTENSIONS;
}
function ApiVersion(major, minor, micro) { this.major = major; this.minor = minor; this.micro = micro; }
function MenuItemStatus(menuItemLabel, enabled, checked) { this.menuItemLabel = menuItemLabel; this.enabled = enabled; this.checked = checked; }
function ContextMenuItemStatus(menuItemID, enabled, checked) { this.menuItemID = menuItemID; this.enabled = enabled; this.checked = checked; }

function CSInterface() { this.hostEnvironment = this.getHostEnvironment(); }

CSInterface.THEME_COLOR_CHANGED_EVENT = "com.adobe.csxs.events.ThemeColorChanged";
CSInterface.prototype.hostEnvironment = window.__adobe_cep__ ? JSON.parse(window.__adobe_cep__.getHostEnvironment()) : null;

CSInterface.prototype.getHostEnvironment = function() {
    if (window.__adobe_cep__) {
        this.hostEnvironment = JSON.parse(window.__adobe_cep__.getHostEnvironment());
        return this.hostEnvironment;
    }
    return null;
};

CSInterface.prototype.closeExtension = function() { if (window.__adobe_cep__) window.__adobe_cep__.closeExtension(); };

CSInterface.prototype.getSystemPath = function(pathType) {
    if (!window.__adobe_cep__) return "";
    var path = decodeURI(window.__adobe_cep__.getSystemPath(pathType));
    var OSVersion = this.getOSInformation();
    if (OSVersion.indexOf("Windows") >= 0) { path = path.replace("file:///", ""); }
    else if (OSVersion.indexOf("Mac") >= 0) { path = path.replace("file://", ""); }
    return path;
};

CSInterface.prototype.evalScript = function(script, callback) {
    if (callback === null || callback === undefined) { callback = function(result) {}; }
    if (window.__adobe_cep__) { window.__adobe_cep__.evalScript(script, callback); }
    else { callback("EvalScript error: not running in CEP host."); }
};

CSInterface.prototype.getApplicationID = function() {
    var appId = this.hostEnvironment ? this.hostEnvironment.appId : "";
    return appId;
};

CSInterface.prototype.getHostCapabilities = function() {
    if (!window.__adobe_cep__) return null;
    return JSON.parse(window.__adobe_cep__.getHostCapabilities());
};

CSInterface.prototype.dispatchEvent = function(event) {
    if (typeof event.data == "object") { event.data = JSON.stringify(event.data); }
    if (window.__adobe_cep__) window.__adobe_cep__.dispatchEvent(event);
};

CSInterface.prototype.addEventListener = function(type, listener, obj) {
    if (window.__adobe_cep__) window.__adobe_cep__.addEventListener(type, listener, obj);
};

CSInterface.prototype.removeEventListener = function(type, listener, obj) {
    if (window.__adobe_cep__) window.__adobe_cep__.removeEventListener(type, listener, obj);
};

CSInterface.prototype.requestOpenExtension = function(extensionId, params) {
    if (window.__adobe_cep__) window.__adobe_cep__.requestOpenExtension(extensionId, params);
};

CSInterface.prototype.getExtensions = function(extensionIds) {
    if (!window.__adobe_cep__) return [];
    var extensionIdsStr = JSON.stringify(extensionIds);
    var extensionsStr = window.__adobe_cep__.getExtensions(extensionIdsStr);
    return JSON.parse(extensionsStr);
};

CSInterface.prototype.getNetworkPreferences = function() {
    if (!window.__adobe_cep__) return null;
    return JSON.parse(window.__adobe_cep__.getNetworkPreferences());
};

CSInterface.prototype.initResourceBundle = function() {
    if (!window.__adobe_cep__) return {};
    var resourceBundle = JSON.parse(window.__adobe_cep__.initResourceBundle());
    return resourceBundle;
};

CSInterface.prototype.dumpInstallationInfo = function() {
    if (!window.__adobe_cep__) return "";
    return window.__adobe_cep__.dumpInstallationInfo();
};

CSInterface.prototype.getOSInformation = function() {
    var userAgent = navigator.userAgent;
    if ((navigator.platform == "Win32") || (navigator.platform == "Windows")) {
        var winVersion = "Windows";
        var winBit = "32";
        if (userAgent.indexOf("Windows") > -1) {
            var version = userAgent.split("Windows ")[1];
            if (version) winVersion += " " + version.split(";")[0];
        }
        if (userAgent.indexOf("WOW64") > -1 || userAgent.indexOf("Win64") > -1) winBit = "64";
        return winVersion + " " + winBit + "-bit";
    }
    else if ((navigator.platform == "MacIntel") || (navigator.platform == "Macintosh")) {
        var result = "Mac OS X";
        return result;
    }
    return "Unknown Operation System";
};

CSInterface.prototype.openURLInDefaultBrowser = function(url) {
    if (window.cep) return cep.util.openURLInDefaultBrowser(url);
};

CSInterface.prototype.getExtensionID = function() {
    return this.hostEnvironment ? window.__adobe_cep__.getExtensionId() : "";
};

CSInterface.prototype.getScaleFactor = function() {
    return window.__adobe_cep__ ? window.__adobe_cep__.getScaleFactor() : 1;
};

CSInterface.prototype.setScaleFactorChangedHandler = function(handler) {
    if (window.__adobe_cep__) window.__adobe_cep__.setScaleFactorChangedHandler(handler);
};

CSInterface.prototype.getCurrentApiVersion = function() {
    if (!window.__adobe_cep__) return null;
    var apiVersion = JSON.parse(window.__adobe_cep__.getCurrentApiVersion());
    return apiVersion;
};

CSInterface.prototype.setPanelFlyoutMenu = function(menu) {
    if (typeof menu != "string") return;
    if (window.__adobe_cep__) window.__adobe_cep__.invokeSync("setPanelFlyoutMenu", menu);
};

CSInterface.prototype.updatePanelMenuItem = function(menuItemLabel, enabled, checked) {
    var ret = false;
    if (this.getCurrentApiVersion().major > 5) {
        var itemStatus = new MenuItemStatus(menuItemLabel, enabled, checked);
        ret = window.__adobe_cep__.invokeSync("updatePanelMenuItem", JSON.stringify(itemStatus));
    }
    return ret;
};

CSInterface.prototype.setContextMenu = function(menu, callback) {
    if (typeof menu != "string") return;
    if (window.__adobe_cep__) window.__adobe_cep__.invokeAsync("setContextMenu", menu, callback);
};

CSInterface.prototype.setContextMenuByJSON = function(menu, callback) {
    if (typeof menu != "string") return;
    if (window.__adobe_cep__) window.__adobe_cep__.invokeAsync("setContextMenuByJSON", menu, callback);
};

CSInterface.prototype.updateContextMenuItem = function(menuItemID, enabled, checked) {
    var itemStatus = new ContextMenuItemStatus(menuItemID, enabled, checked);
    if (window.__adobe_cep__) window.__adobe_cep__.invokeSync("updateContextMenuItem", JSON.stringify(itemStatus));
};

CSInterface.prototype.getWindowState = function() {
    if (window.__adobe_cep__) return window.__adobe_cep__.invokeSync("getWindowState", "");
};

CSInterface.prototype.setWindowTitle = function(title) {
    if (window.__adobe_cep__) window.__adobe_cep__.invokeSync("setWindowTitle", title);
};

CSInterface.prototype.isCEP = function() {
    return !!(window.__adobe_cep__);
};
