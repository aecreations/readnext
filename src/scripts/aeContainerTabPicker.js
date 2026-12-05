/* -*- mode: javascript; tab-width: 8; indent-tabs-mode: nil; js-indent-level: 2 -*- */
/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

class aeContainerTabPicker
{
  static TYPE_JQUERY_CXTMENU = 1;
  static TYPE_LIGHTBOX = 2;

  constructor(aID, aType)
  {
    this._pickerID = aID;
    this._type = aType;
  }


  init(aMenuItemElt, aContextualIdentities)
  {
    aMenuItemElt.addClass("ae-cntr-tab-picker-mnu");

    if (this._type == aeContainerTabPicker.TYPE_JQUERY_CXTMENU) {
      // If container tabs are disabled, or there are no containers defined, then
      // the menu item should be hidden. This should already be controlled by the
      // `visible()` menu item callback.
      if (!browser.contextualIdentities || aContextualIdentities.length == 0) {
        return;
      }
    }
    else if (this._type == aeContainerTabPicker.TYPE_LIGHTBOX) {
      if (!browser.contextualIdentities || aContextualIdentities.length == 0) {
        $(`#${this._pickerID}`).hide();
      }
      else {
        $(`#${this._pickerID}`).show();
      }
    }

    if (this._type == aeContainerTabPicker.TYPE_JQUERY_CXTMENU) {
      let ul = document.createElement("ul");
      ul.role = "group";

      for (let identity of aContextualIdentities) {
        let li = document.createElement("li");
        li.classList.add("container-tab-btn");
        li.title = identity.name;
        li.dataset.cntrName = identity.name;
        li.dataset.cookieStoreId = identity.cookieStoreId;

        let imgSpan = document.createElement("span");
        imgSpan.classList.add("container-tab-btn-icon", `cntr-color-${identity.color}`);
        let img = document.createElement("img");
        img.src = identity.iconUrl;

        imgSpan.append(img);
        li.append(imgSpan);
        ul.append(li);
      }

      let span = document.createElement("span");
      span.id = this._pickerID;
      span.append(browser.i18n.getMessage("mnuOpenCntrTab"));
      span.append(ul);

      aMenuItemElt.append($(span));
    }
    else if (this._type == aeContainerTabPicker.TYPE_LIGHTBOX) {
      for (let identity of aContextualIdentities) {
        let btn = document.createElement("button");
        btn.classList.add("container-tab-btn");
        btn.title = identity.name;
        btn.dataset.cntrName = identity.name;
        btn.dataset.cookieStoreId = identity.cookieStoreId;

        let imgSpan = document.createElement("span");
        imgSpan.classList.add("container-tab-btn-icon", `cntr-color-${identity.color}`);
        let img = document.createElement("img");
        img.src = identity.iconUrl;

        imgSpan.append(img);
        btn.append(imgSpan);

        let mnuDiv = aMenuItemElt.find("div")[0];
        mnuDiv.id = this._pickerID;
        mnuDiv.append(btn);
      }
    }
  }


  update(aMenuItemElt, aContextualIdentities)
  {
    if (this._type == aeContainerTabPicker.TYPE_JQUERY_CXTMENU) {
      let spanElt = $(`#${this._pickerID}`);
      spanElt.remove();
    }
    else if (this._type == aeContainerTabPicker.TYPE_LIGHTBOX) {
      $(`#${this._pickerID} > div`).empty();
    }

    this.init(aMenuItemElt, aContextualIdentities);
  }
}
