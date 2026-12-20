/* Database configuration */

const { connect, connection } = require('mongoose');
const prodMongoURI = process.env.PROD_DATABASE_URL || '';
const devMongoURI = process.env.DEV_DATABASE_URL || '';

const configDB = _ => {
  const mongoURI = (process.env.NODE_ENV === 'production')
    ? prodMongoURI
    : devMongoURI;

  if (!mongoURI) {
    console.error('Database Connection Error: MongoDB URI is not configured in server/.env');
    return;
  }

  try {
    connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  } catch (err) {
    console.error('Initial Database Connection Error!', err.message);
  }

  connection.on('connected', _ =>
    console.log(`Database connected successfully (${connection.name})`)
  );

  connection.on('error', err =>
    console.error('Database Connection Error!', err.message)
  );

};

module.exports = {
  configDB
};