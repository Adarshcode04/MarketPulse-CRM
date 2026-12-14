import mongoose from 'mongoose';
import * as models from '../models/index.js';

const expectedModels = [
  'User',
  'Company',
  'Contact',
  'Lead',
  'Activity',
  'Campaign',
  'CampaignAccount',
  'Task',
  'Notification',
];

const registered = Object.keys(mongoose.models);
const missing = expectedModels.filter((name) => !registered.includes(name));

if (missing.length > 0) {
  console.error(`Missing compiled models: ${missing.join(', ')}`);
  process.exit(1);
}

console.log(`Compiled ${registered.length} Mongoose models: ${registered.join(', ')}`);
for (const name of expectedModels) {
  const model = models[name];
  console.log(
    `- ${name} -> collection "${model.collection.name}", indexes: ${model.schema.indexes().length}`
  );
}
