/* ENTRYPOINT */

// Loading all the relevant dependencies
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const passport = require('passport');
require('dotenv').config();

// Fetching all the configurations
const { configDB } = require('./configs/db.config');
const { configAuth } = require('./configs/auth.config');

configDB();
configAuth(passport);

const app = express();

// Using required middlewares
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(passport.initialize());

app.get('/api/health', (req, res) => {
    res.status(200).json({ success: true, status: 'ok' });
});

app.use('/api', require('./routes/user.route'));
app.use('/api', require('./routes/cloth.route'));

app.use((err, req, res, next) => {
    console.error('[server] Unhandled error:', err.message);
    res.status(err.status || 500).json({
        success: false,
        msg: err.type === 'entity.too.large'
            ? 'Image file is too large. Please upload a smaller image (under 3MB).'
            : 'Internal server error.'
    });
});

// Running the server at port PORT or default 8000
const port = process.env.PORT || 8000;
const server = app.listen(port, () => {
    console.log(`Backend Server is Live!\nListening on port: ${port}`);
});


module.exports = app;
