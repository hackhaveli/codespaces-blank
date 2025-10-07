const express = require('express');
const bodyParser = require('body-parser');
const functions = require('firebase-functions');
const admin = require('firebase-admin');

const app = express();
admin.initializeApp();

// Middlewares
app.use(bodyParser.json());

// Routes
const imageRoutes = require('./routes/imageRoutes');

// Mount routes with clean prefixes
app.use('/upload', imageRoutes);

// Firebase Function
exports.webApp = functions.https.onRequest(app);