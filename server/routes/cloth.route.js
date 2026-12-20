const { Router } = require('express');
const passport = require('passport');
const {
    fetchClothes,
    addCloth,
    deleteCloth,
    requestCloth,
    fetchMyRequests,
    fetchClothRequests,
    updateRequestStatus
} = require('../controllers/clothes.controller');
const clothesRouter = Router();

// Routes for donations and in-app donation requests
clothesRouter.get('/clothes', fetchClothes);
clothesRouter.post('/clothes', passport.authenticate('jwt', { session: false }), addCloth);
clothesRouter.put('/delete-clothes', passport.authenticate('jwt', { session: false }), deleteCloth);
clothesRouter.post('/request', passport.authenticate('jwt', { session: false }), requestCloth);
clothesRouter.get('/requests', passport.authenticate('jwt', { session: false }), fetchMyRequests);
clothesRouter.get('/requests/cloth/:clothId', passport.authenticate('jwt', { session: false }), fetchClothRequests);
clothesRouter.put('/requests/:requestId', passport.authenticate('jwt', { session: false }), updateRequestStatus);

module.exports = clothesRouter;