<?php

// SPDX-License-Identifier: AGPL-3.0-or-later

$CONFIG = [
	'mailaccountcolors' => [
		// Exact account addresses take priority over domain colors.
		'account_colors' => [
			'projects@example.invalid' => '#1765b2',
			'support@team.example.invalid' => '#a94b18',
		],
		'domain_colors' => [
			'team.example.invalid' => '#27806c',
		],
		'color_individual_mailboxes' => true,
		'color_sidebar' => true,
		'account_tint_percent' => 9,
		'sidebar_tint_percent' => 6,
		'highlight_unread' => true,
		'unread_tint_percent' => 11,

		// Default composer dimensions in CSS pixels.
		'resize_editor' => true,
		'new_message_width' => 920,
		'new_message_min_height' => 640,
		'reply_width' => 980,
		'reply_min_height' => 640,
		'contact_pane_width' => 240,
		'collapse_contact_pane_on_reply' => true,
		'adjustable_editor' => true,
		'reply_buttons_in_list' => true,

		// Group receiving aliases by the account that receives their messages.
		'reply_all_aliases' => [
			'support@team.example.invalid' => ['help@team.example.invalid'],
		],
	],
];
