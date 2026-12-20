const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const User = require('../models/user.model');
const { getPublicKey } = require('./keys.config');

const configAuth = passport => {
    const PUB_KEY = getPublicKey();
    const jwtOptions = {
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKey: PUB_KEY,
        algorithms: ['RS256']
    };

    passport.use(new JwtStrategy(jwtOptions, (jwt_payload, done) => {
        User.findById(jwt_payload.id, (err, user) => {
            if (err) return done(err, false);
            if (user) return done(null, user);
            else return done(null, false);
        });
    }));

}

module.exports = {
    configAuth
};