import React from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/header/index.js';
import './styles.css';
import ReactGlobe from 'react-globe';
import FestivalInfo from '../../components/festivalInfo/index';
import { toast } from 'react-toastify';
import axios from 'axios';
import 'react-toastify/dist/ReactToastify.css';
import loggedInUser from '../../services/auth.service';
import { API_URL, CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET } from '../../config';

const CATEGORIES = [
    'Sweaters & Knits',
    'Jackets & Coats',
    'Blankets',
    'Boots & Socks',
    'Caps, Gloves & Scarves',
    'Kids Winter Wear',
    'Other'
];

const MAX_FALLBACK_IMAGE_BYTES = 2 * 1024 * 1024;

function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read the selected image file.'));
        reader.readAsDataURL(file);
    });
}

export default function Globe() {
    const navigate = useNavigate();
    const user = loggedInUser();
    const userToken = user?.token || '';

    const [currentFestival, setCurrentFestival] = React.useState(null);
    const [markers, setMarkers] = React.useState([]);
    const [loadingDonations, setLoadingDonations] = React.useState(true);
    const [showList, setShowList] = React.useState(true);

    const [showRequestsModal, setShowRequestsModal] = React.useState(false);
    const [requestsTab, setRequestsTab] = React.useState('received');
    const [receivedRequests, setReceivedRequests] = React.useState([]);
    const [sentRequests, setSentRequests] = React.useState([]);
    const [loadingMyRequests, setLoadingMyRequests] = React.useState(false);
    const [updatingRequestId, setUpdatingRequestId] = React.useState(null);

    const [showAddModal, setShowAddModal] = React.useState(false);
    const [formTitle, setFormTitle] = React.useState('');
    const [formCategory, setFormCategory] = React.useState(CATEGORIES[0]);
    const [formLatitude, setFormLatitude] = React.useState('');
    const [formLongitude, setFormLongitude] = React.useState('');
    const [formDescription, setFormDescription] = React.useState('');
    const [formImageUrl, setFormImageUrl] = React.useState('');
    const [imageFile, setImageFile] = React.useState(null);
    const [formError, setFormError] = React.useState('');
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [isLocating, setIsLocating] = React.useState(false);

    const fetchMyRequests = React.useCallback(async () => {
        if (!userToken) {
            setReceivedRequests([]);
            setSentRequests([]);
            return;
        }
        setLoadingMyRequests(true);
        try {
            const response = await axios.get(`${API_URL}/requests`, {
                headers: { Authorization: userToken }
            });
            if (response.status === 200 && response.data.success) {
                setReceivedRequests(Array.isArray(response.data.receivedRequests) ? response.data.receivedRequests : []);
                setSentRequests(Array.isArray(response.data.sentRequests) ? response.data.sentRequests : []);
            }
        } catch (_) {
            // Silently skip badge load failures on initial render
        } finally {
            setLoadingMyRequests(false);
        }
    }, [userToken]);

    const fetchDonations = React.useCallback(async () => {
        setLoadingDonations(true);
        try {
            const response = await axios.get(`${API_URL}/clothes`);
            if (response.status === 200 && Array.isArray(response.data.clothes)) {
                const mapped = response.data.clothes
                    .map((item) => {
                        const lat = Number(item.location?.latitude);
                        const lng = Number(item.location?.longitude);
                        if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
                        return {
                            id: item._id,
                            name: item.name,
                            category: item.category || 'Winter Wear',
                            description: item.description,
                            coordinates: [lat, lng],
                            createdBy: item.createdBy,
                            link: item.link || '',
                            value: 10,
                            color: 'red'
                        };
                    })
                    .filter(Boolean);
                setMarkers(mapped);
            } else {
                toast.error('Could not load donations. Please refresh the page.');
            }
        } catch (err) {
            toast.error('Unable to reach server to load donations.');
        } finally {
            setLoadingDonations(false);
        }
    }, []);

    React.useEffect(() => {
        fetchDonations();
        fetchMyRequests();
    }, [fetchDonations, fetchMyRequests]);

    function openRequestsModal() {
        if (!user) {
            toast.info('Please log in to view your requests.');
            navigate('/?auth=login');
            return;
        }
        setShowRequestsModal(true);
        fetchMyRequests();
    }

    async function handleUpdateRequestStatus(requestId, status) {
        if (!userToken) return;
        setUpdatingRequestId(requestId);
        try {
            const response = await axios.put(
                `${API_URL}/requests/${requestId}`,
                { status },
                { headers: { Authorization: userToken } }
            );
            if (response.status >= 200 && response.status < 300 && response.data.success) {
                setReceivedRequests((prev) =>
                    prev.map((r) => (r._id === requestId ? response.data.request : r))
                );
                toast.success(response.data.msg || `Request marked as ${status}.`);
            } else {
                toast.error(response.data?.msg || 'Could not update request status.');
            }
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to update request status.');
        } finally {
            setUpdatingRequestId(null);
        }
    }

    const pendingReceivedCount = receivedRequests.filter((r) => r.status === 'Pending').length;

    const options = React.useMemo(() => ({
        ambientLightColor: 'white',
        globeGlowColor: 'grey',
        globeGlowRadiusScale: 0.2,
        cameraRotateSpeed: 0.5,
        markerTooltipRenderer: (marker) => `${marker.name} (${marker.category || 'Winter Wear'})`
    }), []);

    function markerClicked(marker) {
        setCurrentFestival(marker);
    }

    function openAddModal() {
        if (!user) {
            toast.info('Please log in to add a donation.');
            navigate('/?auth=login');
            return;
        }
        setFormError('');
        setShowAddModal(true);
    }

    function resetAddForm() {
        setFormTitle('');
        setFormCategory(CATEGORIES[0]);
        setFormLatitude('');
        setFormLongitude('');
        setFormDescription('');
        setFormImageUrl('');
        setImageFile(null);
        setFormError('');
    }

    function handleImageFileChange(e) {
        const file = e.target.files && e.target.files[0];
        if (!file) {
            setImageFile(null);
            return;
        }
        if (!file.type.startsWith('image/')) {
            setFormError('Please select a valid image file (PNG, JPG, WebP, etc.).');
            e.target.value = '';
            return;
        }
        setFormError('');
        setImageFile(file);
    }

    async function uploadImageIfProvided() {
        if (!imageFile) {
            return formImageUrl.trim();
        }

        if (CLOUD_NAME) {
            const data = new FormData();
            data.append('file', imageFile);
            data.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
            data.append('cloud_name', CLOUD_NAME);

            const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
                method: 'post',
                body: data
            });
            const uploaded = await res.json();
            if (!res.ok || uploaded.error || (!uploaded.secure_url && !uploaded.url)) {
                throw new Error(uploaded.error?.message || 'Cloudinary image upload failed.');
            }
            return uploaded.secure_url || uploaded.url;
        }

        // Local demo fallback when Cloudinary is not configured
        if (imageFile.size > MAX_FALLBACK_IMAGE_BYTES) {
            throw new Error('Cloudinary is not configured and this image exceeds 2MB. Please pick a smaller image or enter an image URL.');
        }
        return await fileToDataUrl(imageFile);
    }

    async function onAddFormSubmit(e) {
        if (e) e.preventDefault();
        if (!user) {
            toast.error('Please log in to continue.');
            navigate('/?auth=login');
            return;
        }

        setFormError('');
        const trimmedTitle = formTitle.trim();
        const trimmedDesc = formDescription.trim();
        const latNum = Number(formLatitude);
        const lngNum = Number(formLongitude);

        if (!trimmedTitle) {
            setFormError('Please enter a clothing/item name.');
            return;
        }
        if (!trimmedDesc) {
            setFormError('Please enter a description for the item.');
            return;
        }
        if (
            formLatitude === '' ||
            formLongitude === '' ||
            Number.isNaN(latNum) ||
            Number.isNaN(lngNum) ||
            latNum < -90 ||
            latNum > 90 ||
            lngNum < -180 ||
            lngNum > 180
        ) {
            setFormError('Please click "Get Coordinates" or enter valid latitude (-90 to 90) and longitude (-180 to 180).');
            return;
        }

        setIsSubmitting(true);
        try {
            const finalImageLink = await uploadImageIfProvided();

            const addClothData = {
                userId: user.id,
                name: trimmedTitle,
                category: formCategory,
                latitude: String(latNum),
                longitude: String(lngNum),
                description: trimmedDesc,
                link: finalImageLink
            };

            const response = await axios.post(`${API_URL}/clothes`, addClothData, {
                headers: { Authorization: user.token }
            });

            if (response.status >= 200 && response.status < 300 && response.data.success) {
                toast.success(response.data.msg || 'Donation added successfully!');
                const saved = response.data.cloth;
                resetAddForm();
                setShowAddModal(false);
                await fetchDonations();
                if (saved) {
                    setCurrentFestival({
                        id: saved._id,
                        name: saved.name,
                        category: saved.category || formCategory,
                        description: saved.description,
                        coordinates: [Number(saved.location.latitude), Number(saved.location.longitude)],
                        createdBy: saved.createdBy,
                        link: saved.link || '',
                        value: 10,
                        color: 'red'
                    });
                }
            } else {
                const msg = response.data?.msg || 'Failed to add donation.';
                setFormError(msg);
                toast.error(msg);
            }
        } catch (err) {
            const msg = err.response?.data?.msg || err.message || 'Could not save donation. Please try again.';
            setFormError(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    }

    function getLocation() {
        if (!navigator.geolocation) {
            const msg = 'Geolocation is not supported by your browser. Please enter coordinates manually.';
            setFormError(msg);
            toast.error(msg);
            return;
        }

        setIsLocating(true);
        setFormError('');
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setFormLatitude(position.coords.latitude.toFixed(6));
                setFormLongitude(position.coords.longitude.toFixed(6));
                setIsLocating(false);
                toast.success('Location coordinates captured!');
            },
            (err) => {
                setIsLocating(false);
                let msg = 'Could not get your location. Please enter coordinates manually.';
                if (err.code === err.PERMISSION_DENIED) {
                    msg = 'Location permission was denied. You can enter latitude and longitude manually below.';
                } else if (err.code === err.POSITION_UNAVAILABLE) {
                    msg = 'Location information is unavailable. Please enter coordinates manually.';
                } else if (err.code === err.TIMEOUT) {
                    msg = 'Location request timed out. Please try again or enter coordinates manually.';
                }
                setFormError(msg);
                toast.warning(msg);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }

    function handleDeleted(deletedId) {
        setMarkers((prev) => prev.filter((m) => m.id !== deletedId));
        setCurrentFestival(null);
    }

    return (
        <div className="globe-page">
            <Header />
            <ReactGlobe
                height="100vh"
                options={options}
                markers={markers}
                globeCloudsTexture={null}
                onClickMarker={(marker) => markerClicked(marker)}
            />

            {!currentFestival && (
                <div className={`donations-panel ${showList ? 'open' : 'collapsed'}`}>
                    <div className="donations-panel-header" onClick={() => setShowList((v) => !v)}>
                        <span>🧥 Available Donations ({markers.length})</span>
                        <span className="panel-toggle">{showList ? '−' : '+'}</span>
                    </div>
                    {showList && (
                        <div className="donations-panel-body">
                            {loadingDonations ? (
                                <div className="panel-empty">Loading donations...</div>
                            ) : markers.length === 0 ? (
                                <div className="panel-empty">
                                    No donations yet. Be the first to add unused winter clothes!
                                </div>
                            ) : (
                                markers.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className="donation-list-item"
                                        onClick={() => markerClicked(item)}
                                    >
                                        <div className="donation-list-title">{item.name}</div>
                                        <div className="donation-list-meta">
                                            <span className="donation-list-cat">{item.category}</span>
                                            <span>
                                                {item.coordinates[0].toFixed(2)}, {item.coordinates[1].toFixed(2)}
                                            </span>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
            )}

            {showAddModal && (
                <div className="modal" style={{ display: 'flex' }} onClick={() => setShowAddModal(false)}>
                    <form className="form" onSubmit={onAddFormSubmit} onClick={(e) => e.stopPropagation()} noValidate>
                        <div className="form-title">Add Winter Clothes 🧣</div>
                        {user?.email && (
                            <div className="form-info">Posting as: <strong>{user.email}</strong></div>
                        )}
                        {!CLOUD_NAME && (
                            <div className="form-info">
                                Cloudinary is not configured. Uploaded photos under 2MB will be saved using local fallback, or you can paste an image URL.
                            </div>
                        )}
                        {formError && <div className="form-error">{formError}</div>}
                        <div className="form-content">
                            <label htmlFor="cloth-name">Item Name</label>
                            <input
                                id="cloth-name"
                                type="text"
                                placeholder="e.g., Warm Woollen Sweater"
                                onChange={(e) => setFormTitle(e.target.value)}
                                value={formTitle}
                                required
                            />

                            <label htmlFor="cloth-category">Category</label>
                            <select
                                id="cloth-category"
                                value={formCategory}
                                onChange={(e) => setFormCategory(e.target.value)}
                            >
                                {CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>

                            <div className="form-row-2">
                                <div>
                                    <label htmlFor="cloth-lat">Latitude</label>
                                    <input
                                        id="cloth-lat"
                                        type="text"
                                        placeholder="e.g., 28.6139"
                                        onChange={(e) => setFormLatitude(e.target.value)}
                                        value={formLatitude}
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="cloth-lng">Longitude</label>
                                    <input
                                        id="cloth-lng"
                                        type="text"
                                        placeholder="e.g., 77.2090"
                                        onChange={(e) => setFormLongitude(e.target.value)}
                                        value={formLongitude}
                                        required
                                    />
                                </div>
                            </div>

                            <label htmlFor="cloth-file">Photo (optional)</label>
                            <input
                                id="cloth-file"
                                type="file"
                                accept="image/*"
                                onChange={handleImageFileChange}
                            />

                            <label htmlFor="cloth-url">Or Image URL (optional)</label>
                            <input
                                id="cloth-url"
                                type="url"
                                placeholder="https://example.com/sweater.jpg"
                                onChange={(e) => setFormImageUrl(e.target.value)}
                                value={formImageUrl}
                                disabled={Boolean(imageFile)}
                            />

                            <label htmlFor="cloth-desc">Description</label>
                            <textarea
                                id="cloth-desc"
                                rows="3"
                                placeholder="Enter size, condition, and pickup notes"
                                onChange={(e) => setFormDescription(e.target.value)}
                                value={formDescription}
                                required
                            />
                        </div>
                        <div className="buttons">
                            <button
                                type="button"
                                className="explore-button extra"
                                onClick={getLocation}
                                disabled={isLocating}
                            >
                                {isLocating ? 'Locating...' : '📍 Get Coordinates'}
                            </button>
                            <button type="submit" className="explore-button" disabled={isSubmitting}>
                                {isSubmitting ? 'Saving...' : 'Add Donation'}
                            </button>
                            <button
                                type="button"
                                className="explore-button close"
                                onClick={() => setShowAddModal(false)}
                            >
                                Close
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {showRequestsModal && (
                <div className="modal" style={{ display: 'flex' }} onClick={() => setShowRequestsModal(false)}>
                    <div className="form requests-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="form-title">Donation Requests</div>
                        <div className="requests-tabs">
                            <button
                                type="button"
                                className={`requests-tab ${requestsTab === 'received' ? 'active' : ''}`}
                                onClick={() => setRequestsTab('received')}
                            >
                                Received ({receivedRequests.length})
                            </button>
                            <button
                                type="button"
                                className={`requests-tab ${requestsTab === 'sent' ? 'active' : ''}`}
                                onClick={() => setRequestsTab('sent')}
                            >
                                Sent ({sentRequests.length})
                            </button>
                        </div>

                        <div className="requests-list">
                            {loadingMyRequests ? (
                                <div className="incoming-empty" style={{ textAlign: 'center', padding: '16px 0' }}>
                                    Loading requests...
                                </div>
                            ) : requestsTab === 'received' ? (
                                receivedRequests.length === 0 ? (
                                    <div className="incoming-empty" style={{ textAlign: 'center', padding: '16px 0' }}>
                                        No incoming requests for your donations yet.
                                    </div>
                                ) : (
                                    receivedRequests.map((reqItem) => (
                                        <div key={reqItem._id} className="incoming-request-card">
                                            <div className="request-status-header">
                                                <span className="incoming-name">{reqItem.clothName || 'Donation Item'}</span>
                                                <span className={`req-status ${reqItem.status === 'Accepted' ? 'req-accepted' : reqItem.status === 'Declined' ? 'req-declined' : 'req-pending'}`}>
                                                    {reqItem.status}
                                                </span>
                                            </div>
                                            <div className="incoming-email">
                                                From: <strong>{reqItem.requesterName || 'Member'}</strong>
                                                {reqItem.requesterEmail ? ` (${reqItem.requesterEmail})` : ''}
                                            </div>
                                            <div className="request-status-msg">“{reqItem.message}”</div>
                                            {reqItem.status === 'Pending' && (
                                                <div className="incoming-actions">
                                                    <button
                                                        type="button"
                                                        className="req-btn req-btn-accept"
                                                        disabled={updatingRequestId === reqItem._id}
                                                        onClick={() => handleUpdateRequestStatus(reqItem._id, 'Accepted')}
                                                    >
                                                        Accept
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="req-btn req-btn-decline"
                                                        disabled={updatingRequestId === reqItem._id}
                                                        onClick={() => handleUpdateRequestStatus(reqItem._id, 'Declined')}
                                                    >
                                                        Decline
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )
                            ) : sentRequests.length === 0 ? (
                                <div className="incoming-empty" style={{ textAlign: 'center', padding: '16px 0' }}>
                                    You have not requested any donations yet.
                                </div>
                            ) : (
                                sentRequests.map((reqItem) => (
                                    <div key={reqItem._id} className="incoming-request-card">
                                        <div className="request-status-header">
                                            <span className="incoming-name">{reqItem.clothName || 'Donation Item'}</span>
                                            <span className={`req-status ${reqItem.status === 'Accepted' ? 'req-accepted' : reqItem.status === 'Declined' ? 'req-declined' : 'req-pending'}`}>
                                                {reqItem.status}
                                            </span>
                                        </div>
                                        <div className="request-status-msg">“{reqItem.message}”</div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="buttons">
                            <button
                                type="button"
                                className="explore-button close"
                                onClick={() => setShowRequestsModal(false)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {currentFestival ? (
                <FestivalInfo
                    festival={currentFestival}
                    onClose={() => setCurrentFestival(null)}
                    onDeleted={handleDeleted}
                    onRequestUpdated={fetchMyRequests}
                />
            ) : (
                <div className="corner-actions">
                    <button type="button" className="explore-button corner-btn" onClick={openAddModal}>
                        + Add Clothes
                    </button>
                    {user && (
                        <button type="button" className="explore-button corner-btn corner-requests" onClick={openRequestsModal}>
                            My Requests{pendingReceivedCount > 0 ? ` (${pendingReceivedCount})` : ''}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}