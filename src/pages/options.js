/* -*- mode: javascript; tab-width: 8; indent-tabs-mode: nil; js-indent-level: 2 -*- */
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

"use strict";


const CHG_ACCENT_COLOR_DELAY_MS = 500;

let gIsInitialized = false;
let gDialogs = {};
let gTabID;


// Page initialization
$(async () => {
  let [brws, platform] = await Promise.all([
    browser.runtime.getBrowserInfo(),
    browser.runtime.getPlatformInfo(),
  ]);

  let os = platform.os;
  aeExtensionPage.init(os);
  aeInterxn.init(os);
  aeVisual.init(os);

  if (os == "win") {
    document.title = browser.i18n.getMessage("prefsTitleWin");
    $("#pref-hdg").text(browser.i18n.getMessage("prefsHdgWin"));
  }
  else {
    document.title = browser.i18n.getMessage("prefsTitle");
    $("#pref-hdg").text(browser.i18n.getMessage("prefsHdg"));
  }

  let currTab = await browser.tabs.getCurrent();
  gTabID = currTab.id;

  $("#close-tab-after-add-desc").html(sanitizeHTML(browser.i18n.getMessage("closeTabAfterAddDesc")));

  let prefs = await aePrefs.getAllPrefs();
  if (prefs.syncEnabled) {
    $("#sync-status-spinner").show();
  }
  showSyncStatus(prefs);

  if (! prefs.showPageAction) {
    $("#close-tab-after-add-desc").hide();
  }

  $("#auto-delete-when-read").prop("checked", prefs.deleteReadLinks).on("click", aEvent => {
    aePrefs.setPrefs({deleteReadLinks: aEvent.target.checked});
  });

  $("#add-awesome-bar").prop("checked", prefs.showPageAction).on("click", async (aEvent) => {
    let showPageAction = aEvent.target.checked;
    if (showPageAction) {
      $("#close-tab-after-add-desc").show();
    }
    else {
      $("#close-tab-after-add-desc").hide();
    }

    await aePrefs.setPrefs({showPageAction});
    browser.runtime.sendMessage({
      id: "toggle-page-action",
      showPageAction,
    });
  });

  let pgActIconColor = $("#pgact-ico-color")[0];
  pgActIconColor.selectedIndex = prefs.pgActColorOverride;
  pgActIconColor.addEventListener("change", async (aEvent) => {
    await aePrefs.setPrefs({pgActColorOverride: aEvent.target.value});
    // TO DO: Changes to this pref needs to be synced with the page action
    // context menu, and vice versa.
  });

  $("#add-cxt-menu").prop("checked", prefs.showCxtMenu).on("click", aEvent => {
    aePrefs.setPrefs({showCxtMenu: aEvent.target.checked});
  });

  // Firefox Nova accent colors on Firefox 157 and newer.
  $("#use-nova-colors").prop("checked", prefs.useAccentColor).on("click", aEvent => {
    let useAccentColor = aEvent.target.checked;
    aePrefs.setPrefs({useAccentColor});
    setTimeout(() => {
      toggleAccentColor(useAccentColor);
      browser.runtime.sendMessage({
        id: "toggle-accent-color",
        isEnabled: useAccentColor,
      });
    }, CHG_ACCENT_COLOR_DELAY_MS);
  });
  if (aeVersionCmp(brws.version, "157.0") >= 0) {
    $("#use-nova-colors-opt").show();
  }
  else {
    $("#use-nova-colors-opt").hide();
  }

  $("#close-tab-after-add").prop("checked", prefs.closeTabAfterAdd).on("click", aEvent => {
    aePrefs.setPrefs({closeTabAfterAdd: aEvent.target.checked});
  });

  $("#hilite-new-links").prop("checked", prefs.highlightNewLink).on("click", aEvent => {
    aePrefs.setPrefs({highlightNewLink: aEvent.target.checked});
  });

  $("#auto-close-sidebar").prop("checked", prefs.closeSidebarAfterNav).on("click", aEvent => {
    aePrefs.setPrefs({closeSidebarAfterNav: aEvent.target.checked});
  });

  $("#open-in-curr-tab").prop("checked", prefs.linkClickAction == aeConst.OPEN_LINK_IN_CURRENT_TAB);
  $("#open-in-new-tab").prop("checked", prefs.linkClickAction == aeConst.OPEN_LINK_IN_NEW_TAB);

  $('input[type="radio"][name="open-links-in"]').on("click", aEvent => {
    aePrefs.setPrefs({linkClickAction: aEvent.target.value});
  });

  initDialogs();
  if (prefs.defDlgBtnFollowsFocus) {
    aeInterxn.initDialogButtonFocusHandlers();
  }

  aeExtensionPage.initLinkHandlers(".hyperlink");
  aeInterxn.suppressBrowserContextMenu();
  aeVisual.preloadMsgBoxIcons();
  aeVisual.cacheIcons(
    "dropbox.svg",
    "success.svg"
  );
  toggleAccentColor(prefs.useAccentColor);
  gIsInitialized = true;

  // Check if the cloud file host connection wizard should be opened automatically.
  let openConnectWiz = await browser.runtime.sendMessage({id: "should-open-connect-wiz"});
  if (openConnectWiz) {
    gDialogs.connectWiz.showModal();
  }
});


function initDialogs()
{
  // Initialize UI strings for user contribution CTA in the About dialog.
  // This needs to be done first so that link handling can be properly
  // initialized by aeExtensionPage.
  let usrContribCTA = $("#usr-contrib-cta");
  usrContribCTA.append(sanitizeHTML(`<label id="usr-contrib-cta-hdg">${browser.i18n.getMessage("aboutContribHdg")}</label>&nbsp;&nbsp;`));
  usrContribCTA.append(sanitizeHTML(`<a href="${aeConst.DONATE_URL}" class="hyperlink">${browser.i18n.getMessage("aboutDonate")}</a>&nbsp;`));
  usrContribCTA.append(sanitizeHTML(`<label id="usr-contrib-cta-conj">${browser.i18n.getMessage("aboutContribConj")}</label>&nbsp;`));
  usrContribCTA.append(sanitizeHTML(`<a href="${aeConst.L10N_URL}" class="hyperlink">${browser.i18n.getMessage("aboutL10n")}</a>`));

  gDialogs.connectWiz = new aeDialog("#connect-dlg");
  gDialogs.connectWiz.setProps({
    backnd: null,
    fhUI: null,
    fhChooser: null,
  });
  
  gDialogs.connectWiz.goToPage = function (aPageID)
  {
    this.find(".dlg-content > .wiz-page").hide();
    this.find(`.dlg-content > #${aPageID}`).show();

    let btnAccept = this.find(".dlg-btns > .dlg-accept");
    let btnCancel = this.find(".dlg-btns > .dlg-cancel");

    switch (aPageID) {
    case "connect-to":
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("setupSync");
      break;

    case "authz-prologue":
      this.backnd = this.fhChooser.value;
      this.fhUI = aeFileHostUI(this.backnd);
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("connWizTitle1", this.fhUI.fileHostName);
      this.find("#authz-prologue > .wiz-icon").addClass(this.fhUI.fileHostKey);
      this.find("#authz-prologue .title").text(browser.i18n.getMessage("connWizTitle1", this.fhUI.fileHostName));
      this.find(".dlg-btns > .dlg-accept").addClass("default");
      $("#authz-instr").text(browser.i18n.getMessage("wizAuthzInstr1", this.fhUI.fileHostName));
      break;

    case "authz-progress":
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("connWizTitle2");
      this.find("#authz-progress > .wiz-icon").addClass(this.fhUI.fileHostKey);
      this.find(".dlg-btns > button").attr("disabled", "true");
      break;

    case "authz-success":
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("connWizTitle3");
      $("#authz-succs-msg").text(browser.i18n.getMessage("wizAuthzSuccs", this.fhUI.fileHostName));
      btnAccept.removeAttr("disabled").text(browser.i18n.getMessage("btnClose"));
      btnCancel.hide();
      this.changeKeyboardNavigableElts([btnAccept.get(0)]);
      break;

    case "authz-retry":
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("connWizTitle1");
      $("#authz-interrupt").text(browser.i18n.getMessage("wizAuthzInterrupt", this.fhUI.fileHostName));
      this.find(".dlg-btns > button").removeAttr("disabled");
      btnAccept.text(browser.i18n.getMessage("btnRetry"));
      break;

    case "authz-network-error":
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("connWizTitNetErr");
      this.find(".dlg-btns > button").removeAttr("disabled");
      btnAccept.text(browser.i18n.getMessage("btnRetry"));
      break;

    case "authz-googdrv-perm-error":
      this._dlgElt[0].ariaLabel = browser.i18n.getMessage("connWizTitNetErr");
      this.find(".dlg-btns > button").removeAttr("disabled");
      btnAccept.text(browser.i18n.getMessage("btnClose"));
      btnCancel.hide();
      revokeGoogleDriveAccess();
      break;

    default:
      break;
    }
  };

  gDialogs.connectWiz.getPageID = function ()
  {
    let rv;
    let pages = this.find(".dlg-content > .wiz-page").toArray();
    let page = pages.filter(aPage => $(aPage).css("display") == "block");

    if (page.length == 1) {
      rv = page[0].id;
    }
    return rv;
  };

  gDialogs.connectWiz.onInit = function ()
  {
    this.find(".dlg-btns > .dlg-accept").attr("disabled", true);
    this.goToPage("connect-to");
  };

  gDialogs.connectWiz.onAccept = async function ()
  {
    let currPg = this.getPageID();

    switch (currPg) {
    case "connect-to":
      this.goToPage("authz-prologue");
      break;

    case "authz-prologue":
    case "authz-retry":
    case "authz-network-error":
      this.goToPage("authz-progress");
      connectCloudFileSvc(this.backnd);
      break;

    case "authz-googdrv-perm-error":
    case "authz-success":
      this.close();
      break;

    default:
      break;
    }    
  };

  gDialogs.connectWiz.onUnload = function ()
  {
    this.find(`#connect-to #fh-picker input[type="radio"]`).prop("checked", false);
    this.find("#authz-prologue > .wiz-icon").removeClass("dropbox onedrive googledrive");
    this.find("#authz-progress > .wiz-icon").removeClass("dropbox onedrive googledrive");
    this.find(".dlg-btns > .dlg-accept").addClass("default").text(browser.i18n.getMessage("btnNext"));
    this.find(".dlg-btns > .dlg-cancel").removeAttr("disabled").show();
    this.goToPage("connect-to");
  };

  gDialogs.disconnectConfirm = new aeDialog("#disconnect-dlg");
  gDialogs.disconnectConfirm.onFirstInit = function ()
  {
    this.find(".dlg-btns > .dlg-btn-disconn").on("click", async (aEvent) => {
      let syncPrefs = {
        syncEnabled: false,
        syncBackend: null,
        accessToken: null,
        refreshToken: null,
        fileHostUsr: null,
        syncFileID: null,  // Google Drive
      };

      try {
        await browser.runtime.sendMessage({id: "sync-disconnected-from-ext-prefs"});
      }
      catch {}

      await aePrefs.setPrefs(syncPrefs);
      try {
        await browser.runtime.sendMessage({
          id: "sync-setting-changed",
          syncEnabled: syncPrefs.syncEnabled,
        });
      }
      catch {}

      this.close();
      showSyncStatus(syncPrefs.syncEnabled);
      
      if ($("#retry-conn").is(":visible")) {
        $("#retry-conn").hide();
      }
      if ($("#reauthorize").is(":visible")) {
        $("#reauthorize").hide();
      }
    });
  };
  gDialogs.disconnectConfirm.onInit = async function ()
  {
    let syncBackend = await aePrefs.getPref("syncBackend");
    let {fileHostName} = aeFileHostUI(syncBackend);

    $("#disconnect-confirm").text(browser.i18n.getMessage("disconnTitle", fileHostName));
  };
  gDialogs.disconnectConfirm.focusedSelector = ".dlg-btns > .dlg-accept";

  gDialogs.about = new aeDialog("#about-dlg");
  gDialogs.about.setProps({
    extInfo: null,
  });
  gDialogs.about.onFirstInit = function ()
  {
    if (! this.extInfo) {
      let extManifest = browser.runtime.getManifest();
      this.extInfo = {
        name: extManifest.name,
        version: extManifest.version,
        description: extManifest.description,
        homePgURL: extManifest.homepage_url,
      };
    }
    
    $("#ext-name").text(this.extInfo.name);
    $("#ext-ver").text(browser.i18n.getMessage("aboutExtVer", this.extInfo.version));
    $("#ext-desc").text(this.extInfo.description);
    $("#ext-home-pg-link").attr("href", this.extInfo.homePgURL);
  };

  let fileHostChooser = new aeChooser("#connect-dlg #connect-to #fh-picker", gDialogs.connectWiz);
  fileHostChooser.onClick = aEvent => {
    $("#connect-dlg .dlg-btns > .dlg-accept").removeAttr("disabled");
  };
  aeExtensionPage.addChooser(fileHostChooser)
  aeExtensionPage.initChooserHandlers();

  gDialogs.connectWiz.fhChooser = fileHostChooser;
}


async function showSyncStatus(aPrefs)
{
  async function getFileHostUsr()
  {
    let rv = await browser.runtime.sendMessage({id: "get-username"});
    return rv;
  }
  // END nested function

  let toggleSyncBtn = $("#toggle-sync");

  if (aPrefs.syncEnabled) {
    let {fileHostName, iconPath} = aeFileHostUI(aPrefs.syncBackend);
    let fileHostUsr = aPrefs.fileHostUsr;

    // Always query the cloud file host for the user's account info to verify
    // the connection.
    try {
      fileHostUsr = await getFileHostUsr();
    }
    catch (e) {
      log("Read Next::options.js: showSyncStatus(): Error returned from inner helper function getFileHostUsr():\n" + e);
      
      $("#sync-icon").css({backgroundImage: ""}).removeClass().addClass("conn-error");
      $("#sync-status").addClass("warning");

      // Need to check error type this way, because the error object type info
      // is lost when passed between extension pages via extension messaging.
      if (e.message.includes("NetworkError")) {  // TypeError
        $("#sync-status").text(browser.i18n.getMessage("errNoConnEx", fileHostName));
        $("#retry-conn").css({display: "inline"});
      }
      else if (e.message.includes("invalid_grant")) {  // aeAuthorizationError
        $("#sync-status").text(browser.i18n.getMessage("reauthzMsgBar", fileHostName));
        $("#reauthorize").css({display: "inline"});
      }
      else {
        // Generic connection error
        $("#sync-status").text(browser.i18n.getMessage("errNoConn", fileHostName));
        $("#retry-conn").css({display: "inline"});
      }
      
      toggleSyncBtn.text(browser.i18n.getMessage("btnDisconnect"));
      if (! toggleSyncBtn.is(":visible")) {
        toggleSyncBtn.css({display: "inline"});
      }
      if ($("#sync-status-spinner").is(":visible")) {
        $("#sync-status-spinner").hide();
      }
      return;
    }

    aePrefs.setPrefs({fileHostUsr});
    toggleSyncBtn.text(browser.i18n.getMessage("btnDisconnect"));
    if (! toggleSyncBtn.is(":visible")) {
      toggleSyncBtn.css({display: "inline"});
    }

    $("#sync-icon").removeClass();
    $("#sync-icon").css({backgroundImage: `url("${iconPath}")`});
    $("#sync-status").removeClass();
    if ($("#sync-status-spinner").is(":visible")) {
      $("#sync-status-spinner").hide();
    }

    let syncStatus = sanitizeHTML(`<div id="fh-svc-info">${browser.i18n.getMessage("connectedTo", fileHostName)}</div><input type="text" id="fh-usr-info" value="${fileHostUsr}" readonly>`);
    $("#sync-status").html(syncStatus);
    $("#retry-conn, #reauthorize").hide();
    toggleSyncBtn.text(browser.i18n.getMessage("btnDisconnect"));
  }
  else {
    $("#sync-icon").css({backgroundImage: ""}).removeClass().addClass("nosync");
    $("#sync-status").empty().removeClass().text(browser.i18n.getMessage("noSync"));
    toggleSyncBtn.text(browser.i18n.getMessage("btnConnect"));   
  }

  if (! toggleSyncBtn.is(":visible")) {
    toggleSyncBtn.css({display: "inline"});
  }
}


function setInitSyncProgressIndicator(aInProgress)
{
  if (aInProgress) {
    $(document.body).css({cursor: "progress"});
    $("#toggle-sync").attr("disabled", "true");
    $("#init-sync-spinner").css({display: "inline-block"});
  }
  else {
    $(document.body).css({cursor: "unset"});
    $("#toggle-sync").removeAttr("disabled");     
    $("#init-sync-spinner").hide();
  }
}


async function connectCloudFileSvc(aBackend)
{
  // Initialize cloud file host backend
  setInitSyncProgressIndicator(true);
  aeOAuth.init(aBackend);
  let authzCode, tokens;
  try {
    authzCode = await aeOAuth.getAuthorizationCode();
  }
  catch (e) {
    warn(e);

    if (e instanceof TypeError) {
      // TypeError: NetworkError when attempting to fetch resource.
      gDialogs.connectWiz.goToPage("authz-network-error");
    }
    else if (e instanceof RangeError) {
      // CSRF token mismatch.
      alert("A CSRF token mismatch was detected during authorization. Aborting.");
      gDialogs.connectWiz.close();
    }
    else {
      gDialogs.connectWiz.goToPage("authz-retry");
    }
    setInitSyncProgressIndicator(false);
    return;
  }

  try {
    tokens = await aeOAuth.getAccessToken();
  }
  catch (e) {
    warn(e);

    if (e instanceof TypeError) {
      // TypeError: NetworkError when attempting to fetch resource.
      gDialogs.connectWiz.goToPage("authz-network-error");
    }
    else if (e instanceof aeAuthorizationError) {
      // aeAuthorizationError: Insufficient permissions granted for Google Drive.
      gDialogs.connectWiz.goToPage("authz-googdrv-perm-error");
    }
    else {
      gDialogs.connectWiz.goToPage("authz-retry");
    }
  }
  finally {
    setInitSyncProgressIndicator(false);
  }

  if (! tokens) {
    return;
  }

  gDialogs.connectWiz.goToPage("authz-success");

  let syncPrefs = {
    syncEnabled: true,
    syncBackend: aBackend,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };

  await aePrefs.setPrefs(syncPrefs);
  try {
    await browser.runtime.sendMessage({
      id: "sync-setting-changed",
      syncEnabled: syncPrefs.syncEnabled,
    });
  }
  catch {}

  showSyncStatus(syncPrefs);
}


async function revokeGoogleDriveAccess()
{
  try {
    await aeOAuth.revokeAccessToken();
  }
  catch (e) {
    console.error(e);
    alert(browser.i18n.getMessage("wizGoogDrvRevokErr"));
  }
}


function toggleAccentColor(aIsEnabled)
{
  aeVisual.enableAccentColor(aIsEnabled);
  document.body.dataset.nova = aIsEnabled;
}


//
// Event handlers
//

browser.runtime.onMessage.addListener(aMessage => {
  let resp;
  
  switch (aMessage.id) {
  case "ping-ext-prefs-pg":
    resp = {
      isExtPrefsPgOpen: true,
      tabID: gTabID,
    };
    break;
    
  case "open-connection-wiz":
    gDialogs.connectWiz.showModal();
    break;

  case "sync-reading-list":
    if (aMessage.isReauthorized) {
      // Update sync status if necessary.
      aePrefs.getAllPrefs().then(aPrefs => {
        showSyncStatus(aPrefs);
      });
    }
    break;

  default:
    break;
  }

  if (resp) {
    return Promise.resolve(resp);
  }
});


$("#toggle-sync").on("click", async (aEvent) => {
  let syncEnabled = await aePrefs.getPref("syncEnabled");

  if (syncEnabled) {
    gDialogs.disconnectConfirm.showModal();
  }
  else {
    gDialogs.connectWiz.showModal();
  }
});


$("#retry-conn").on("click", async (aEvent) => {
  $("#sync-icon").removeClass().addClass("nosync");
  $("#sync-status").empty().removeClass();
  $("#sync-status-spinner").show();
  $("#retry-conn, #toggle-sync").hide();
  
  let prefs = await aePrefs.getAllPrefs();
  showSyncStatus(prefs);
});


$("#reauthorize").on("click", aEvent => {
  browser.runtime.sendMessage({id: "reauthorize"});
});


$("#about-btn").on("click", aEvent => { gDialogs.about.showModal() });


$(window).on("focus", async (aEvent) => {
  // This event handler is meant to be fired when the extension preferences page
  // was already opened and has been given the focus.  Skip if the page is just
  // being loaded.
  if (! gIsInitialized) {
    return;
  }

  // Check if the cloud file host connection wizard should be opened automatically.
  let openConnectWiz = await browser.runtime.sendMessage({id: "should-open-connect-wiz"});
  if (openConnectWiz) {
    gDialogs.connectWiz.showModal();
  } 
});


$(window).on("keydown", aEvent => {
  if (aEvent.key == "Enter") {
    if (aeDialog.isOpen()) {
      if (aEvent.target.tagName == "BUTTON" && !aEvent.target.classList.contains("default")) {
        aEvent.target.click();
      }
      else {
        aeDialog.acceptDlgs();
      }
    }
    else {
      if (aEvent.target.tagName == "BUTTON") {
        aEvent.target.click();
      }
    }
    aEvent.preventDefault();
  }
  else if (aEvent.key == "Escape" && aeDialog.isOpen()) {
    aeDialog.cancelDlgs();
  }
  else if (aEvent.key == " ") {
    if (aEvent.target.tagName == "A") {
      aEvent.target.click();
    }
  }
  else {
    aeInterxn.suppressBrowserShortcuts(aEvent, aeConst.DEBUG);
  }
});


//
// Utilities
//

function sanitizeHTML(aHTMLStr)
{
  return DOMPurify.sanitize(aHTMLStr, { SAFE_FOR_JQUERY: true });
}

function log(aMessage)
{
  if (aeConst.DEBUG) { console.log(aMessage) }
}

function warn(aMessage)
{
  if (aeConst.DEBUG) { console.warn(aMessage) }
}
