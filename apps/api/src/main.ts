import 'reflect-metadata';

import { Logger } from '@nestjs/common';

import { createApp } from './bootstrap.js';
import { AppConfig } from './config/app-config.js';

const app = await createApp();
const port = app.get(AppConfig).get('PORT');
await app.listen({ port, host: '0.0.0.0' });
Logger.log(`API listening on port ${port}`, 'Bootstrap');
