# Changelog

## 1.5.0

- Changed the app ID and configuration key to `mailtweaks`, the PHP namespace to `MailTweaks`, and the configuration filename to `mailtweaks.config.php`.
- Added a migration script that carries existing local settings into the new app and backs up the legacy installation.

## 1.4.0

- Renamed the app to Mail Tweaks and kept the `mailaccountcolors` app ID for existing installations.
- Made account colors, domain colors, and reply-all alias mappings opt-in through local configuration.
- Added English documentation, anonymized example settings, reproducible ZIP packaging, and the full AGPL license text.

## 1.3.0

- Added Reply and Reply all buttons to message rows with hover and keyboard-focus support.

## Earlier versions

- Added per-account colors for unified and individual mailboxes, sidebar colors, and unread tints.
- Added configurable composer dimensions, movable and resizable floating composers, and a collapsed contact pane on replies.
- Added per-account alias cleanup for reply-all drafts.
