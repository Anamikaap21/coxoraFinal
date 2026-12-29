const express = require('express');
const engagementController = require('../controllers/engagementController');
const { authenticatePublic, optionalPublicAuth } = require('../middleware/auth');
const { enquiryLimiter } = require('../middleware/rateLimit');
const validate = require('../middleware/validate');
const { enquiryValidator, siteVisitValidator } = require('../validators/validators');

const enquiryRouter = express.Router();
enquiryRouter.post('/', enquiryLimiter, optionalPublicAuth, enquiryValidator, validate, engagementController.createEnquiry);
enquiryRouter.get('/my-enquiries', authenticatePublic, engagementController.getMyEnquiries);

const siteVisitRouter = express.Router();
siteVisitRouter.post('/', enquiryLimiter, optionalPublicAuth, siteVisitValidator, validate, engagementController.createSiteVisit);
siteVisitRouter.get('/my-visits', authenticatePublic, engagementController.getMySiteVisits);

const favouriteRouter = express.Router();
favouriteRouter.use(authenticatePublic);
favouriteRouter.get('/', engagementController.getFavourites);
favouriteRouter.post('/:propertyId', engagementController.addFavourite);
favouriteRouter.delete('/:propertyId', engagementController.removeFavourite);

module.exports = { enquiryRouter, siteVisitRouter, favouriteRouter };
