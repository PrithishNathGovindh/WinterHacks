import React from 'react';
import { useNavigate } from 'react-router-dom';
import './styles.css';
import cap from '../../images/cap.png';
import loggedInUser from '../../services/auth.service';
import { API_URL } from '../../config';
import { toast } from 'react-toastify';
import axios from 'axios';
import 'react-toastify/dist/ReactToastify.css';

function statusClass(status) {
    if (status === 'Accepted') return 'req-status req-accepted';
    if (status === 'Declined') return 'req-status req-declined';
    return 'req-status req-pending';
}

export default function FestivalInfo({ festival, onClose, onDeleted, onRequestUpdated }) {
    const navigate = useNavigate();
    const user = loggedInUser();
    const userToken = user?.token || '';
    const userId = user?.id || '';
    const userEmail = user?.email || '';

    const [showRequestModal, setShowRequestModal] = React.useState(false);
    const [formMessage, setFormMessage] = React.useState('');
    const [requestError, setRequestError] = React.useState('');
    const [isBusy, setIsBusy] = React.useState(false);
    const [imgFailed, setImgFailed] = React.useState(false);

    const [myRequest, setMyRequest] = React.useState(null);
    const [incomingRequests, setIncomingRequests] = React.useState([]);
    const [loadingRequests, setLoadingRequests] = React.useState(false);

    const festivalId = festival ? festival.id : null;
    const isOwner = Boolean(festival && userId && userId === festival.createdBy);

    const loadClothRequests = React.useCallback(async () => {
        if (!festivalId || !userToken) {
            setMyRequest(null);
            setIncomingRequests([]);
            return;
        }
        setLoadingRequests(true);
        try {
            const response = await axios.get(`${API_URL}/requests/cloth/${festivalId}`, {
                headers: { Authorization: userToken }
            });
            if (response.status === 200 && response.data.success) {
                setMyRequest(response.data.myRequest || null);
                setIncomingRequests(Array.isArray(response.data.incomingRequests) ? response.data.incomingRequests : []);
            }
        } catch (_) {
            // Leave existing state quietly if request status cannot be loaded
        } finally {
            setLoadingRequests(false);
        }
    }, [festivalId, userToken]);

    React.useEffect(() => {
        setImgFailed(false);
        setShowRequestModal(false);
        setFormMessage('');
        setRequestError('');
        loadClothRequests();
    }, [festivalId, loadClothRequests]);

    if (!festival) return null;

    const hasCoords = Array.isArray(festival.coordinates)
        && festival.coordinates.length === 2
        && !Number.isNaN(Number(festival.coordinates[0]))
        && !Number.isNaN(Number(festival.coordinates[1]));

    const mapsUrl = hasCoords
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${festival.coordinates[0]},${festival.coordinates[1]}`)}`
        : '';

    const hasPendingRequest = Boolean(myRequest && myRequest.status === 'Pending');

    function goBack() {
        if (onClose) onClose();
    }

    async function handleDelete() {
        if (!user) {
            toast.error('Please log in to delete your donation.');
            return;
        }
        const confirmed = window.confirm(`Are you sure you want to delete "${festival.name}"?`);
        if (!confirmed) return;

        setIsBusy(true);
        try {
            const response = await axios.put(
                `${API_URL}/delete-clothes`,
                { clothId: festival.id },
                { headers: { Authorization: user.token } }
            );
            if (response.status >= 200 && response.status < 300 && response.data.success) {
                toast.success(response.data.msg || 'Donation removed.');
                if (onDeleted) onDeleted(festival.id);
                if (onRequestUpdated) onRequestUpdated();
            } else {
                toast.error(response.data?.msg || 'Could not delete donation.');
            }
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to delete donation. Please try again.');
        } finally {
            setIsBusy(false);
        }
    }

    function openRequestModal() {
        if (!user) {
            toast.info('Please log in to request this donation.');
            navigate('/?auth=login');
            return;
        }
        setRequestError('');
        setShowRequestModal(true);
    }

    async function requestCloth(e) {
        if (e) e.preventDefault();
        if (!user) {
            toast.error('Please log in to request this item.');
            return;
        }
        const trimmedMsg = formMessage.trim();
        if (!trimmedMsg) {
            setRequestError('Please write a short message for the donor.');
            return;
        }

        setRequestError('');
        setIsBusy(true);
        try {
            const response = await axios.post(
                `${API_URL}/request`,
                {
                    clothId: festival.id,
                    reqMessage: trimmedMsg
                },
                { headers: { Authorization: user.token } }
            );
            if (response.status >= 200 && response.status < 300 && response.data.success && response.data.request) {
                setMyRequest(response.data.request);
                setFormMessage('');
                setShowRequestModal(false);
                toast.success(response.data.msg || 'Request saved!');
                if (onRequestUpdated) onRequestUpdated();
            } else {
                const msg = response.data?.msg || 'Could not save your request.';
                setRequestError(msg);
                toast.error(msg);
            }
        } catch (err) {
            const msg = err.response?.data?.msg || 'Failed to save request. Please try again.';
            if (err.response?.data?.request) {
                setMyRequest(err.response.data.request);
            }
            setRequestError(msg);
            toast.error(msg);
        } finally {
            setIsBusy(false);
        }
    }

    async function handleStatusUpdate(requestId, status) {
        if (!user) return;
        setIsBusy(true);
        try {
            const response = await axios.put(
                `${API_URL}/requests/${requestId}`,
                { status },
                { headers: { Authorization: user.token } }
            );
            if (response.status >= 200 && response.status < 300 && response.data.success) {
                setIncomingRequests((prev) =>
                    prev.map((r) => (r._id === requestId ? response.data.request : r))
                );
                toast.success(response.data.msg || `Request marked as ${status}.`);
                if (onRequestUpdated) onRequestUpdated();
            } else {
                toast.error(response.data?.msg || 'Could not update request status.');
            }
        } catch (err) {
            toast.error(err.response?.data?.msg || 'Failed to update request status.');
        } finally {
            setIsBusy(false);
        }
    }

    const showImage = Boolean(festival.link && festival.link !== 'no url' && !imgFailed);

    return (
        <>
            <button type="button" className="button" onClick={goBack}>
                ← Back to Globe
            </button>
            <div className="right-container" data-aos="fade-left">
                <div className="title-container">
                    <img src={cap} className="cap" alt="" />
                    <div className="title-meta">
                        <span className="category-badge">{festival.category || 'Winter Wear'}</span>
                        <div className="title-text">{festival.name}</div>
                    </div>
                    {isOwner ? (
                        <button
                            type="button"
                            className="explore-button close detail-action-btn"
                            onClick={handleDelete}
                            disabled={isBusy}
                        >
                            {isBusy ? 'Deleting...' : 'Delete'}
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="explore-button detail-action-btn"
                            onClick={openRequestModal}
                            disabled={hasPendingRequest}
                        >
                            {hasPendingRequest ? 'Requested' : 'Request'}
                        </button>
                    )}
                </div>

                <div className="image-container">
                    {showImage ? (
                        <img
                            className="product-image"
                            src={festival.link}
                            alt={festival.name}
                            onError={() => setImgFailed(true)}
                        />
                    ) : (
                        <div className="product-image-placeholder">
                            🧥
                            <span>No photo uploaded</span>
                        </div>
                    )}
                </div>

                <div className="description-container">{festival.description}</div>

                {!isOwner && myRequest && (
                    <div className="request-status-box">
                        <div className="request-status-header">
                            <strong>Your Request</strong>
                            <span className={statusClass(myRequest.status)}>{myRequest.status}</span>
                        </div>
                        <div className="request-status-msg">“{myRequest.message}”</div>
                    </div>
                )}

                {isOwner && (
                    <div className="incoming-requests-box">
                        <div className="request-status-header">
                            <strong>Incoming Requests ({incomingRequests.length})</strong>
                        </div>
                        {loadingRequests ? (
                            <div className="incoming-empty">Loading requests...</div>
                        ) : incomingRequests.length === 0 ? (
                            <div className="incoming-empty">No requests for this item yet.</div>
                        ) : (
                            incomingRequests.map((reqItem) => (
                                <div key={reqItem._id} className="incoming-request-card">
                                    <div className="request-status-header">
                                        <span className="incoming-name">{reqItem.requesterName || 'Sharity Member'}</span>
                                        <span className={statusClass(reqItem.status)}>{reqItem.status}</span>
                                    </div>
                                    {reqItem.requesterEmail && (
                                        <div className="incoming-email">{reqItem.requesterEmail}</div>
                                    )}
                                    <div className="request-status-msg">“{reqItem.message}”</div>
                                    {reqItem.status === 'Pending' && (
                                        <div className="incoming-actions">
                                            <button
                                                type="button"
                                                className="req-btn req-btn-accept"
                                                disabled={isBusy}
                                                onClick={() => handleStatusUpdate(reqItem._id, 'Accepted')}
                                            >
                                                Accept
                                            </button>
                                            <button
                                                type="button"
                                                className="req-btn req-btn-decline"
                                                disabled={isBusy}
                                                onClick={() => handleStatusUpdate(reqItem._id, 'Declined')}
                                            >
                                                Decline
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                )}

                {hasCoords && (
                    <div className="location-meta">
                        <span>
                            📍 {Number(festival.coordinates[0]).toFixed(4)}, {Number(festival.coordinates[1]).toFixed(4)}
                        </span>
                        <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="map-inline-link"
                        >
                            Open in Maps ↗
                        </a>
                    </div>
                )}
            </div>

            {showRequestModal && (
                <div className="modal" style={{ display: 'flex' }} onClick={() => setShowRequestModal(false)}>
                    <form className="form" onSubmit={requestCloth} onClick={(e) => e.stopPropagation()} noValidate>
                        <div className="form-title">Request This Item 🙋</div>
                        <div className="form-subtitle">Your request will be saved in Sharity for the donor to review.</div>
                        {requestError && <div className="form-error">{requestError}</div>}
                        <div className="form-content">
                            <label htmlFor="req-email">Your Email (from your account)</label>
                            <input
                                id="req-email"
                                type="email"
                                value={userEmail}
                                readOnly
                                placeholder="Logged-in account email"
                            />
                            <label htmlFor="req-message">Message</label>
                            <textarea
                                id="req-message"
                                rows="4"
                                placeholder="Introduce yourself and share when you can pick up the item..."
                                onChange={(e) => setFormMessage(e.target.value)}
                                value={formMessage}
                                required
                            />
                        </div>
                        <div className="buttons">
                            <button type="submit" className="explore-button" disabled={isBusy}>
                                {isBusy ? 'Sending...' : 'Send Request'}
                            </button>
                            <button
                                type="button"
                                className="explore-button close"
                                onClick={() => setShowRequestModal(false)}
                            >
                                Close
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}