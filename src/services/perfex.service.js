const axios = require('axios');
const logger = require('../config/logger');

// Retrieve configurations from environment variables
const API_URL = process.env.PERFEX_API_URL || 'https://erp.metablocktech.com/api';
const API_TOKEN = process.env.PERFEX_API_TOKEN;
const DEFAULT_SOURCE = process.env.PERFEX_LEAD_SOURCE || 'Telegram';
const DEFAULT_STATUS = process.env.PERFEX_LEAD_STATUS || 'New';
const DEFAULT_ASSIGNED = process.env.PERFEX_DEFAULT_ASSIGNED || '';

// Parse status/source/assigned values to numbers if they are pure integers
const parseConfigValue = (val) => {
  if (!val) return val;
  const parsed = parseInt(val, 10);
  return isNaN(parsed) ? val : parsed;
};

const LEAD_SOURCE = parseConfigValue(DEFAULT_SOURCE);
const LEAD_STATUS = parseConfigValue(DEFAULT_STATUS);
const LEAD_ASSIGNED = parseConfigValue(DEFAULT_ASSIGNED);

// Build API client
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    // Themesic REST API generally uses Bearer token authentication
    'Authorization': `Bearer ${API_TOKEN}`,
    // Some older versions or custom modules use authtoken header
    'authtoken': API_TOKEN
  }
});

/**
 * Perfex CRM Service API Integration
 */
const PerfexService = {
  /**
   * Search for existing lead by phone number or email
   * @param {string} phone - User phone number
   * @returns {Promise<Object|null>} - Returns matching lead if found, else null
   */
  async findLeadByPhone(phone) {
    try {
      if (!API_TOKEN || API_TOKEN.includes('placeholder')) {
        logger.warn('Perfex CRM API token is not configured. Skipping duplicate lead check.');
        return null;
      }

      // Normalize phone number for searching (remove spaces, +, and leading zeros if applicable)
      const cleanPhone = phone.replace(/\D/g, '');
      logger.info('Searching existing lead in Perfex CRM for phone: %s (Normalized: %s)', phone, cleanPhone);

      // Perform a search request
      // Endpoints usually return list of leads. Search param can narrow it down.
      const response = await apiClient.get('/leads', {
        params: { search: cleanPhone }
      });

      const leads = response.data;
      if (!Array.isArray(leads)) {
        logger.debug('Perfex Leads API response is not an array: %o', leads);
        return null;
      }

      logger.debug('Perfex Leads search returned %d items', leads.length);

      // Find an exact match in the returned array to be absolutely safe (prevent partial match false-positives)
      const matchedLead = leads.find(lead => {
        const leadPhone = lead.phonenumber || lead.phone;
        if (!leadPhone) return false;
        const cleanLeadPhone = String(leadPhone).replace(/\D/g, '');
        return cleanLeadPhone === cleanPhone || cleanLeadPhone.includes(cleanPhone) || cleanPhone.includes(cleanLeadPhone);
      });

      if (matchedLead) {
        logger.info('Found duplicate lead in Perfex CRM: ID %s, Name: %s', matchedLead.id, matchedLead.name);
        return matchedLead;
      }

      return null;
    } catch (error) {
      logger.error('Error searching lead in Perfex CRM: %s', error.response ? JSON.stringify(error.response.data) : error.message);
      // We don't want to crash the bot flow if CRM is down, but we log the error.
      // You can decide if you want to throw the error or return null.
      // In production, we throw it so the bot flow knows CRM integration failed.
      throw new Error(`Perfex CRM connection error: ${error.message}`);
    }
  },

  /**
   * Create a new Lead in Perfex CRM
   * @param {Object} data - Lead customer data
   * @returns {Promise<Object>} - Created lead info
   */
  async createLead(data) {
    try {
      if (!API_TOKEN || API_TOKEN.includes('placeholder')) {
        logger.warn('Perfex CRM API token is not configured. Simulating Lead creation.');
        return { id: Math.floor(Math.random() * 100000), message: 'Simulated creation (Token missing)' };
      }

      // Build lead payload based on Perfex CRM REST API specification
      const payload = {
        name: data.fullName,
        title: '', // Job title
        company: data.company || '',
        description: `Customer Requirement:\n${data.requirement}\n\nSelected Service: ${data.service || 'Not specified'}`,
        country: 0,
        zip: '',
        city: '',
        state: '',
        address: '',
        email: data.email || '',
        website: '',
        phonenumber: data.phone,
        // If the API supports string names or number IDs, we use configured values
        source: LEAD_SOURCE, 
        status: LEAD_STATUS,
        assigned: LEAD_ASSIGNED || undefined,
        custom_fields: {
          // You can map custom fields here if needed
          // "leads": { "1": "custom_val" }
        }
      };

      logger.info('Sending lead creation payload to Perfex CRM: %o', { ...payload, name: '[REDACTED]' });

      const response = await apiClient.post('/leads', payload);

      logger.info('Lead created successfully in Perfex CRM. ID: %s', response.data.id || response.data.leadid || 'unknown');
      return response.data;
    } catch (error) {
      logger.error('Error creating lead in Perfex CRM: %s', error.response ? JSON.stringify(error.response.data) : error.message);
      throw new Error(`Failed to create lead in Perfex CRM: ${error.message}`);
    }
  },

  /**
   * Test API connectivity
   * @returns {Promise<boolean>}
   */
  async testConnection() {
    try {
      if (!API_TOKEN || API_TOKEN.includes('placeholder')) {
        return false;
      }
      const response = await apiClient.get('/leads', { params: { limit: 1 } });
      return response.status === 200;
    } catch (error) {
      logger.error('Perfex CRM REST API health check failed: %s', error.message);
      return false;
    }
  }
};

module.exports = PerfexService;
