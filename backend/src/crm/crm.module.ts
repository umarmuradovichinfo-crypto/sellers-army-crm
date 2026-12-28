import { IcalController } from './ical.controller';
import { WebhooksController } from './webhooks.controller';
import { Module } from '@nestjs/common';
import { Mailer } from '../auth/mailer';

import { ActivityService } from './activity.service';
import { CrmAnalyticsController } from './analytics.controller';
import { DashboardController } from './dashboard.controller';
import { DonoController } from './dono.controller';
import { AiropController } from './airop.controller';
import { DonoService } from './dono.service';
import { SalesbotController } from './salesbot.controller';
import { SalesbotService } from './salesbot.service';
import { CrmAnalyticsService } from './analytics.service';
import { AutomationController } from './automation.controller';
import { AutomationService } from './automation.service';
import { ChatController, TelegramWebhookController, ShortLinkController } from './chat.controller';
import { WebChatController } from './webchat.controller';
import { ChatService } from './chat.service';
import { TelegramClient } from './telegram.client';
import { ContactsController } from './contacts.controller';
import { ContactsService } from './contacts.service';
import { CrmController } from './crm.controller';
import { CrmImportController } from './crm-import.controller';
import { CrmImportService } from './crm-import.service';
import { CrmService } from './crm.service';
import { CrmFormsController, PublicCrmFormsController } from './crm-forms.controller';
import { CrmFormsService } from './crm-forms.service';
import { CrmSettingsController } from './crm-settings.controller';
import { CrmSettingsService } from './crm-settings.service';
import { GoalsController } from './goals.controller';
import { GoalsService } from './goals.service';
import { KitobBotController } from './kitob-bot.controller';
import { KitobBotService } from './kitob-bot.service';
import { UnitEconomicsController } from './unit-economics.controller';
import { UnitEconomicsService } from './unit-economics.service';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { PipelineSettingsService } from './pipeline-settings.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { ReminderService } from './reminder.service';
import { LeadContactBackfill } from './lead-contact.util';

@Module({
  controllers: [IcalController, WebhooksController, 
    CrmController,
    CrmSettingsController,
    CrmImportController,
    AutomationController,
    CrmAnalyticsController,
    DashboardController,
    SalesbotController,
    DonoController,
    AiropController,
    ContactsController,
    NotificationController,
    CrmFormsController,
    PublicCrmFormsController,
    ProductsController,
    GoalsController,
    UnitEconomicsController,
    KitobBotController,
    ChatController,
    TelegramWebhookController,
    ShortLinkController,
    WebChatController,
  ],
  providers: [
    Mailer,
    CrmService,
    ActivityService,
    AutomationService,
    SalesbotService,
    DonoService,
    PipelineSettingsService,
    NotificationService,
    CrmSettingsService,
    CrmImportService,
    CrmAnalyticsService,
    ContactsService,
    CrmFormsService,
    ProductsService,
    GoalsService,
    UnitEconomicsService,
    KitobBotService,
    ReminderService,
    LeadContactBackfill,
    ChatService,
    TelegramClient,
  ],
  exports: [ChatService, NotificationService, ActivityService, CrmFormsService, AutomationService, PipelineSettingsService, TelegramClient, CrmService],
})
export class CrmModule {}
