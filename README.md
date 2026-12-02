# Mail Tweaks

An independent add-on for Nextcloud Mail with account colors, composer controls, and quick replies.

- Use account or domain colors in the unified inbox, individual mailboxes, and folder sidebar.
- Set a separate background tint for unread messages.
- Open new messages and replies with larger composers. Move a floating composer by its title bar, resize it from the top-left corner, or double-click the title bar to reset it.
- Start replies with the contact pane collapsed. Open it from the composer toolbar when needed.
- Reply or reply all from the action bar on a message row.
- Remove configured receiving aliases from the initial reply-all draft.

The add-on targets **Nextcloud 35** with **Mail 5.13.5**. Composer sizing and window controls apply to floating composers at viewport widths of 1000 CSS pixels and above. Focus the resize handle and use the arrow keys to resize by keyboard.

## Install

1. Enable the Mail app in Nextcloud. Extract the Mail Tweaks install ZIP, or use the `mailtweaks` directory from this repository.
2. Copy the complete `mailtweaks` directory into a configured Nextcloud apps directory, such as `custom_apps/`.
3. Optionally install the sample configuration as described below.
4. From the Nextcloud installation directory, run the following command as the web server user. This example uses `www-data`.

   ```sh
   sudo -u www-data php occ app:enable mailtweaks
   ```

5. Reload Nextcloud Mail in your browser.

### Upgrade from Mail Account Colors

Version 1.5.0 uses the app ID `mailtweaks`, the PHP namespace `MailTweaks`, and the configuration file `config/mailtweaks.config.php` with a `mailtweaks` key.

To move from `mailaccountcolors`, extract the install ZIP outside Nextcloud and run the included migration script as root. Supply your Nextcloud installation path and the extracted `mailtweaks` directory.

```sh
bash scripts/migrate-legacy.sh /var/www/nextcloud /tmp/mail-tweaks-1.5.0/mailtweaks
```

The script requires the old `config/mailaccountcolors.config.php`. It copies its settings into the new configuration key, validates PHP files, and backs up the old app and configuration under `/root`. It enables the new app before archiving the old files. On enable failure, it restores the old app. After a successful switch, it removes the old app's standard registration keys through `occ`. The web server user defaults to `www-data` and can be overridden with `MAIL_TWEAKS_WEB_USER`.

If you relied on built-in mappings in an early release, add those values to the old configuration before migrating. Color and alias maps have empty defaults starting with 1.4.0.

## Configure

Copy the [sample configuration](examples/mailtweaks.config.php) to `config/mailtweaks.config.php` in your Nextcloud installation and replace the example values. You can also set the `mailtweaks` key in your main Nextcloud configuration.

| Key | Default | Effect |
|---|---|---|
| `account_colors` | `[]` | Map full account addresses to hex colors. These entries take priority over domain colors. |
| `domain_colors` | `[]` | Map domains to hex colors as a fallback for accounts on that domain. |
| `color_individual_mailboxes` | `true` | Apply account colors in individual mailboxes as well as unified views. |
| `color_sidebar` | `true` | Color account headings and folders in the sidebar. |
| `account_tint_percent` | `9` | Background tint for read messages with an account color. |
| `sidebar_tint_percent` | `6` | Background tint for sidebar account headings and folders. |
| `highlight_unread` | `true` | Add a tint for unread rows. |
| `unread_tint_percent` | `11` | Background tint for unread rows. |
| `resize_editor` | `true` | Apply initial composer size settings on desktop. |
| `new_message_width`, `new_message_min_height` | `920`, `640` | Initial width and minimum height for a new message. |
| `reply_width`, `reply_min_height` | `980`, `640` | Initial width and minimum height for a reply. |
| `contact_pane_width` | `240` | Preferred width for the open contact pane. |
| `collapse_contact_pane_on_reply` | `true` | Start replies with the contact pane closed. |
| `adjustable_editor` | `true` | Enable moving and resizing floating composers. |
| `reply_buttons_in_list` | `true` | Show reply buttons when a message row is hovered or focused. |
| `reply_all_aliases` | `[]` | Map full receiving account addresses to lists of exact aliases. |

Use integers from 0 to 100 for tints, positive integer CSS pixels for dimensions, and three- or six-digit hex codes with a leading `#` for colors. Mail Tweaks passes the configured appearance settings to signed-in Mail users through Nextcloud's page state. Changes take effect after reloading the Mail page.

### Reply-all aliases

For example, the sample maps `support@team.example.invalid` to `help@team.example.invalid`. When a message arrives at that alias in the matching account, reply all can trim it from the prefilled To and Cc fields. Matching ignores case and uses exact addresses. The original sender and Reply-To recipients take precedence. Cleanup only applies when at least one To recipient can be kept.

## Development and license

See [DEVELOPMENT.md](DEVELOPMENT.md) for the architecture, tests, and packaging commands, and [CHANGELOG.md](CHANGELOG.md) for the release history. Maintained by **crispyduck00**.

Mail Tweaks is licensed under the [GNU Affero General Public License v3.0 or later](LICENSE).
