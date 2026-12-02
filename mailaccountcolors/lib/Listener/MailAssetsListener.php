<?php

// SPDX-License-Identifier: AGPL-3.0-or-later

declare(strict_types=1);

namespace OCA\MailAccountColors\Listener;

use OCA\MailAccountColors\AppInfo\Application;
use OCA\MailAccountColors\AppearanceSettings;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\IConfig;
use OCP\Util;

/** @implements IEventListener<BeforeTemplateRenderedEvent> */
final class MailAssetsListener implements IEventListener {
	public function __construct(
		private IConfig $config,
		private IInitialState $initialState,
	) {
	}

	public function handle(Event $event): void {
		if (!($event instanceof BeforeTemplateRenderedEvent)
			|| !$event->isLoggedIn()
			|| $event->getResponse()->getApp() !== 'mail') {
			return;
		}

		$config = $this->config->getSystemValue(Application::APP_ID, []);
		$this->initialState->provideInitialState('appearance', AppearanceSettings::fromConfig($config));
		Util::addStyle(Application::APP_ID, 'mail-appearance');
		Util::addScript(Application::APP_ID, 'mail-appearance');
	}
}
