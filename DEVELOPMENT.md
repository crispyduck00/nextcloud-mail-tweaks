# Development

Mail Tweaks started as a way to tell multiple accounts apart in the unified inbox. It grew to cover unread styling, the floating composer, and reply actions for people who work across several mailboxes.

## How it works

| Path | Role |
|---|---|
| `mailaccountcolors/appinfo/info.xml` | App name, release version, compatibility, and legacy app ID. |
| `mailaccountcolors/lib/AppInfo/Application.php` | Registers the template-rendering listener. |
| `mailaccountcolors/lib/Listener/MailAssetsListener.php` | Loads validated system configuration and serves the assets on authenticated Mail pages. |
| `mailaccountcolors/lib/AppearanceSettings.php` | Defaults and validation for the `mailaccountcolors` configuration key. |
| `mailaccountcolors/js/mail-appearance.js` | Reads the Vue 2 components, adds UI controls, and hooks Pinia actions during reply-all draft creation. |
| `mailaccountcolors/css/mail-appearance.css` | Applies account accents, tints, and floating-composer styles. |

The app stores its settings in Nextcloud's configuration files. Nextcloud handles app registration and draft storage through its normal mechanisms. There is no separate database schema, background job, or frontend build.

The frontend depends on CSS classes, Vue 2 component names, and Pinia actions from [Mail 5.13.5](https://github.com/nextcloud/mail/tree/v5.13.5). Verify those contracts when updating the compatibility target.

## Check changes

Run the syntax and behavior checks with Node.js 20 or newer. Use the same PHP version as your Nextcloud instance for PHP linting.

```sh
node --check mailaccountcolors/js/mail-appearance.js
node --test tests/*.test.mjs
find mailaccountcolors/lib examples -name '*.php' -exec php -l {} \;
```

The JavaScript tests exercise the asset through synthetic page and store objects. For the integration check, install the app on a test instance with two sample accounts.

1. Try unified and individual mailboxes, the folder sidebar, and read and unread messages.
2. Open a new message and a reply. Check initial sizes, the contact pane, dragging, keyboard resizing, minimize and maximize, and a narrow viewport.
3. Open replies using the message view and row actions. Verify To and Cc with a configured receiving alias, an explicit Reply-To, and a separate account with no alias rule.

Use only sample mailboxes and messages if you capture a screenshot for the README.

## Build an install ZIP

Update `appinfo/info.xml` and the changelog for the release. The package script uses Python 3 and derives the filename from the app version.

```sh
python3 scripts/package.py
unzip -t dist/mail-tweaks-v1.4.0.zip
```

The ZIP contains the installable app directory, a sample configuration, the README, and the changelog. When adding a file the app needs at runtime, include it in the package file list. Tag the release commit with the corresponding version, for example `v1.4.0`.
