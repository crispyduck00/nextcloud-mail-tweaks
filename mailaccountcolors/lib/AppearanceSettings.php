<?php

// SPDX-License-Identifier: AGPL-3.0-or-later

declare(strict_types=1);

namespace OCA\MailAccountColors;

final class AppearanceSettings {
	private const DEFAULTS = [
		'account_colors' => [],
		'domain_colors' => [],
		'color_individual_mailboxes' => true,
		'color_sidebar' => true,
		'account_tint_percent' => 9,
		'sidebar_tint_percent' => 6,
		'highlight_unread' => true,
		'unread_tint_percent' => 11,
		'resize_editor' => true,
		'new_message_width' => 920,
		'new_message_min_height' => 640,
		'reply_width' => 980,
		'reply_min_height' => 640,
		'contact_pane_width' => 240,
		'collapse_contact_pane_on_reply' => true,
		'adjustable_editor' => true,
		'reply_buttons_in_list' => true,
		'reply_all_aliases' => [],
	];

	public static function fromConfig(mixed $config): array {
		$settings = self::DEFAULTS;
		if (!is_array($config)) {
			return $settings;
		}

		foreach (['account_colors', 'domain_colors'] as $key) {
			if (is_array($config[$key] ?? null)) {
				$settings[$key] = self::readColors($config[$key]);
			}
		}
		if (is_array($config['reply_all_aliases'] ?? null)) {
			$settings['reply_all_aliases'] = self::readReplyAliases($config['reply_all_aliases']);
		}

		foreach (['color_individual_mailboxes', 'color_sidebar', 'highlight_unread', 'resize_editor', 'collapse_contact_pane_on_reply', 'adjustable_editor', 'reply_buttons_in_list'] as $key) {
			if (is_bool($config[$key] ?? null)) {
				$settings[$key] = $config[$key];
			}
		}

		foreach (['account_tint_percent', 'sidebar_tint_percent', 'unread_tint_percent'] as $key) {
			$value = $config[$key] ?? null;
			if (is_int($value) && $value >= 0 && $value <= 100) {
				$settings[$key] = $value;
			}
		}

		foreach (['new_message_width', 'new_message_min_height', 'reply_width', 'reply_min_height', 'contact_pane_width'] as $key) {
			$value = $config[$key] ?? null;
			if (is_int($value) && $value > 0) {
				$settings[$key] = $value;
			}
		}

		return $settings;
	}

	private static function readColors(array $entries): array {
		$colors = [];
		foreach ($entries as $key => $color) {
			if (is_string($key) && trim($key) !== '' && is_string($color)
				&& preg_match('/\A#(?:[0-9a-f]{3}|[0-9a-f]{6})\z/i', $color)) {
				$colors[trim($key)] = $color;
			}
		}
		return $colors;
	}

	private static function readReplyAliases(array $entries): array {
		$aliases = [];
		foreach ($entries as $account => $addresses) {
			if (!is_string($account) || !str_contains($account, '@') || !is_array($addresses)) {
				continue;
			}
			foreach ($addresses as $address) {
				if (is_string($address) && str_contains($address, '@')) {
					$aliases[trim($account)][] = trim($address);
				}
			}
		}
		return $aliases;
	}
}
