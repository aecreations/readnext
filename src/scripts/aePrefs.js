/* -*- mode: javascript; tab-width: 8; indent-tabs-mode: nil; js-indent-level: 2 -*- */
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

"use strict";


let aePrefs = {
  // Background script state persistence
  _defaultBkgdState: {
    _reauthzNotifcnShown: false,
    _syncPaused: false,
    _renameDlgSrcWndID: null,
  },
  
  // User preferences and customizations
  _defaultPrefs: {
    syncEnabled: false,
    syncBackend: null,
    accessToken: null,
    refreshToken: null,
    fileHostUsr: null,
    deleteReadLinks: false,
    localLastModifiedTime: null,
    syncInterval: aeConst.SYNC_INTERVAL_MINS,
    showPageAction: true,
    showCxtMenu: true,
    boldUnreadBkmks: true,
    toolbar: true,
    searchBar: true,
    closeTabAfterAdd: false,
    closeSidebarAfterNav: false,
    allowEditLinks: true,
    linkClickAction: aeConst.OPEN_LINK_IN_CURRENT_TAB,
    highlightNewLink: true,
    autoUpdateUnreadFilter: true,
    defDlgBtnFollowsFocus: false,
    isKauaiVerUp: true,
    useAccentColor: null,
    saveFilter: true,
    filter: aeConst.FILTER_ALL,
    pgActColorOverride: aeConst.PGACT_COLOR_AUTO,

    // Applicable to Google Drive file host.
    syncFileID: null,
    readingListSliceLength: null,
  },

  
  getPrefKeys()
  {
    let allPrefs = {...this._defaultBkgdState, ...this._defaultPrefs};
    return Object.keys(allPrefs);
  },

  async getPref(aPrefName)
  {
    let pref = await browser.storage.local.get(aPrefName);
    let rv = pref[aPrefName];
    
    return rv;
  },

  async getAllPrefs()
  {
    let rv = await browser.storage.local.get(this.getPrefKeys());
    return rv;
  },

  async setPrefs(aPrefMap)
  {
    await browser.storage.local.set(aPrefMap);
  },

  async setDefaultBkgdState()
  {
    await browser.storage.local.set(this._defaultBkgdState);
  },


  //
  // Version upgrade handling
  //

  hasUserPrefs(aPrefs)
  {
    return ("syncEnabled" in aPrefs);
  },

  async setUserPrefs(aPrefs) {
    let prefs = {
      syncEnabled: false,
      syncBackend: null,
      accessToken: null,
      refreshToken: null,
      fileHostUsr: null,
      deleteReadLinks: false,
      localLastModifiedTime: null,
      syncInterval: aeConst.SYNC_INTERVAL_MINS,
      showPageAction: true,
      showCxtMenu: true,
      boldUnreadBkmks: true,
      toolbar: true,
      searchBar: true,
      syncFileID: null,
      readingListSliceLength: null,      
    };
    
    await this._addPrefs(aPrefs, prefs);
  },

  hasPomaikaiPrefs(aPrefs)
  {
    // Version 0.8.3
    return ("closeTabAfterAdd" in aPrefs);
  },

  async setPomaikaiPrefs(aPrefs)
  {
    let prefs = {
      closeTabAfterAdd: false,
    };
    await this._addPrefs(aPrefs, prefs);
  },

  hasMauiPrefs(aPrefs)
  {
    // Version 1.1
    return ("closeSidebarAfterNav" in aPrefs);
  },

  async setMauiPrefs(aPrefs)
  {
    let prefs = {
      closeSidebarAfterNav: false,
      allowEditLinks: true,
    };
    await this._addPrefs(aPrefs, prefs);
  },

  hasMaunaKeaPrefs(aPrefs) {
    // Version 1.1b2
    return ("linkClickAction" in aPrefs);
  },

  async setMaunaKeaPrefs(aPrefs) {
    let prefs = {
      linkClickAction: aeConst.OPEN_LINK_IN_CURRENT_TAB,

      // Disable experimental feature from ver 1.1b1
      allowEditLinks: false,
    };
    await this._addPrefs(aPrefs, prefs);
  },

  hasOahuPrefs(aPrefs) {
    // Version 1.5
    return ("highlightNewLink" in aPrefs);
  },

  async setOahuPrefs(aPrefs) {
    let prefs = {
      _reauthzNotifcnShown: false,
      _syncPaused: false,
      _renameDlgSrcWndID: null,

      highlightNewLink: true,
      autoUpdateUnreadFilter: true,
      defDlgBtnFollowsFocus: false,
      
      // Enable renaming of links, which was introduced but disabled
      // in version 1.1
      allowEditLinks: true,
    };
    await this._addPrefs(aPrefs, prefs);
  },

  hasKauaiPrefs(aPrefs) {
    // Version 1.6
    return ("isKauaiVerUp" in aPrefs);
  },

  async setKauaiPrefs(aPrefs) {
    let prefs = {isKauaiVerUp: true};
    await this._addPrefs(aPrefs, prefs);

    // Remove deprecated prefs
    await this._removePrefs(aPrefs, ["readingListSliceLength"]);
  },

  hasKawaiPrefs(aPrefs) {
    // Version 2.0
    return ("saveFilter" in aPrefs);
  },

  async setKawaiPrefs(aPrefs) {
    let prefs = {
      useAccentColor: null,
      saveFilter: true,
      filter: aeConst.FILTER_ALL,
    };
    await this._addPrefs(aPrefs, prefs);
  },

  hasKawaiBeta3Prefs(aPrefs) {
    // Version 2.0b3
    return ("pgActColorOverride" in aPrefs);
  },

  async setKawaiBeta3Prefs(aPrefs) {
    let prefs = {pgActColorOverride: aeConst.PGACT_COLOR_AUTO};
    await this._addPrefs(aPrefs, prefs);
  },


  //
  // Helper methods
  //

  async _addPrefs(aCurrPrefs, aNewPrefs)
  {
    for (let pref in aNewPrefs) {
      aCurrPrefs[pref] = aNewPrefs[pref];
    }

    await this.setPrefs(aNewPrefs);
  },

  async _removePrefs(aCurrPrefs, aOldPrefs)
  {
    for (let pref in aOldPrefs) {
      delete aCurrPrefs[pref];
    }

    await browser.storage.local.remove(aOldPrefs);
  },
};
