require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');
const TelegramBot = require('node-telegram-bot-api');

async function testConnections() {
  console.log('==================================================');
  console.log('🛠️  DIAGNOSTICS: TELEGRAM CRM LEAD SYSTEM  🛠️');
  console.log('==================================================\n');

  let success = true;

  // 1. Test MongoDB Connection
  console.log('1️⃣ Checking MongoDB Connection...');
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/telegram_crm';
  console.log(`   Connecting to: ${mongoUri.replace(/\/\/.*@/, '//***:***@')}`);
  
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
    console.log('   ✅ MongoDB Connected Successfully!');
    console.log(`   Host: ${mongoose.connection.host}`);
    console.log(`   Database Name: ${mongoose.connection.name}`);
    await mongoose.connection.close();
  } catch (err) {
    console.log(`   ❌ MongoDB Connection Failed: ${err.message}`);
    success = false;
  }
  console.log('');

  // 2. Test Telegram Bot Token
  console.log('2️⃣ Checking Telegram Bot...');
  const botToken = process.env.BOT_TOKEN;
  
  if (!botToken || botToken.includes('placeholder')) {
    console.log('   ❌ Telegram Bot Token is missing or placeholder!');
    success = false;
  } else {
    try {
      const bot = new TelegramBot(botToken, { polling: false });
      const botInfo = await bot.getMe();
      console.log('   ✅ Telegram Bot Connection Valid!');
      console.log(`   Bot Username: @${botInfo.username}`);
      console.log(`   Bot Name: ${botInfo.first_name}`);
      console.log(`   Can Join Groups: ${botInfo.can_join_groups}`);
    } catch (err) {
      console.log(`   ❌ Telegram Bot Verification Failed: ${err.message}`);
      success = false;
    }
  }
  console.log('');

  // 3. Test Perfex CRM REST API
  console.log('3️⃣ Checking Perfex CRM REST API Connection...');
  const apiUrl = process.env.PERFEX_API_URL || 'https://erp.metablocktech.com/api';
  const apiToken = process.env.PERFEX_API_TOKEN;

  if (!apiToken || apiToken.includes('placeholder')) {
    console.log('   ❌ Perfex API Token is missing or placeholder!');
    success = false;
  } else {
    console.log(`   Endpoint: ${apiUrl}`);
    try {
      const response = await axios.get(`${apiUrl}/leads`, {
        timeout: 6000,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiToken}`,
          'authtoken': apiToken
        },
        params: { limit: 1 }
      });

      console.log('   ✅ Perfex CRM Connection Successful!');
      console.log(`   Response Status: ${response.status} ${response.statusText}`);
      console.log(`   Leads fetched successfully: ${Array.isArray(response.data) ? 'Yes' : 'No'}`);
    } catch (err) {
      console.log(`   ❌ Perfex CRM Connection Failed: ${err.message}`);
      if (err.response) {
        console.log(`   Response Status: ${err.response.status}`);
        console.log(`   Response Data:`, err.response.data);
      }
      success = false;
    }
  }
  
  console.log('==================================================');
  if (success) {
    console.log('🎉 DIAGNOSTICS SUCCESSFUL: All systems green! 🎉');
  } else {
    console.log('⚠️  DIAGNOSTICS FAILED: Please fix configuration issues above. ⚠️');
  }
  console.log('==================================================');
  process.exit(success ? 0 : 1);
}

testConnections();
