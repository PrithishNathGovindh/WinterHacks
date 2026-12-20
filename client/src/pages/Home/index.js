import React from 'react';
import Header from '../../components/header/index.js';
import axios from 'axios';
import './styles.css';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import loggedInUser from '../../services/auth.service';
import { API_URL } from '../../config';
import 'react-toastify/dist/ReactToastify.css';

let images = require.context('../../images', true);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Home() {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [currIndex, setCurrIndex] = React.useState(0);
    const [showLogin, setShowLogin] = React.useState(false);
    const [showRegister, setShowRegister] = React.useState(false);

    const [registerName, setRegisterName] = React.useState('');
    const [registerEmail, setRegisterEmail] = React.useState('');
    const [registerPassword, setRegisterPassword] = React.useState('');

    const [loginEmail, setLoginEmail] = React.useState('');
    const [loginPassword, setLoginPassword] = React.useState('');

    const [authError, setAuthError] = React.useState('');
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const user = loggedInUser();

    const content = [
        {
            title: 'This Christmas...',
            description: "Be someone's secret Santa🎅 Gift a smile by donating your discarded and used winter wears for someone in need.",
            image: 'diwali.jpg'
        },
        {
            title: 'Connect',
            description: 'Register and add used winter wears such as sweaters, jackets, blankets, boots, anything you feel might be useful for others.',
            image: 'holi.jpg'
        },
        {
            title: 'Find Donation Centres',
            description: "If you don't want to post individually, get connected with various Donation Centres around the globe and donate or receive items.",
            image: 'christmas.jpg'
        }
    ];

    React.useEffect(() => {
        const timer = setTimeout(() => {
            setCurrIndex((prev) => (prev + 1) % 3);
        }, 7000);
        return () => clearTimeout(timer);
    }, [currIndex]);

    React.useEffect(() => {
        const authParam = searchParams.get('auth');
        if (user) {
            if (authParam) {
                setSearchParams({}, { replace: true });
            }
            return;
        }
        if (authParam === 'login') {
            setAuthError('');
            setShowRegister(false);
            setShowLogin(true);
            setSearchParams({}, { replace: true });
        } else if (authParam === 'register') {
            setAuthError('');
            setShowLogin(false);
            setShowRegister(true);
            setSearchParams({}, { replace: true });
        }
    }, [searchParams, setSearchParams, user]);

    function openLoginModal() {
        if (user) {
            navigate('/globe');
            return;
        }
        setAuthError('');
        setShowRegister(false);
        setShowLogin(true);
    }

    function openRegisterModal() {
        if (user) {
            navigate('/globe');
            return;
        }
        setAuthError('');
        setShowLogin(false);
        setShowRegister(true);
    }

    function closeModal() {
        setAuthError('');
        setShowLogin(false);
        setShowRegister(false);
    }

    async function onLoginSubmit(e) {
        if (e) e.preventDefault();
        setAuthError('');

        const trimmedEmail = loginEmail.trim().toLowerCase();
        if (!trimmedEmail || !loginPassword) {
            setAuthError('Please enter both your email address and password.');
            return;
        }
        if (!EMAIL_REGEX.test(trimmedEmail)) {
            setAuthError('Please enter a valid email address.');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await axios.post(`${API_URL}/login`, {
                email: trimmedEmail,
                password: loginPassword
            });

            if (response.status >= 200 && response.status < 300 && response.data.success) {
                const userData = {
                    name: response.data.fullname,
                    email: response.data.email || trimmedEmail,
                    id: response.data._id,
                    token: response.data.token
                };
                localStorage.setItem('user', JSON.stringify(userData));
                toast.success(response.data.msg || 'Logged in successfully!');
                setShowLogin(false);
                navigate('/globe');
            } else {
                const msg = response.data?.msg || 'Login failed. Please try again.';
                setAuthError(msg);
                toast.error(msg);
            }
        } catch (err) {
            const msg = err.response?.data?.msg || 'Unable to log in. Please check that the server is running and try again.';
            setAuthError(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    }

    async function onRegisterSubmit(e) {
        if (e) e.preventDefault();
        setAuthError('');

        const trimmedName = registerName.trim();
        const trimmedEmail = registerEmail.trim().toLowerCase();

        if (!trimmedName || !trimmedEmail || !registerPassword) {
            setAuthError('Please fill in your full name, email address, and password.');
            return;
        }
        if (!EMAIL_REGEX.test(trimmedEmail)) {
            setAuthError('Please enter a valid email address.');
            return;
        }
        if (registerPassword.length < 6) {
            setAuthError('Password must be at least 6 characters long.');
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await axios.post(`${API_URL}/register`, {
                fullname: trimmedName,
                email: trimmedEmail,
                password: registerPassword
            });

            if (response.status >= 200 && response.status < 300 && response.data.success) {
                toast.success(response.data.msg || 'Registered successfully!');
                setRegisterName('');
                setRegisterPassword('');
                setShowRegister(false);
                if (response.data.autoVerified) {
                    setLoginEmail(trimmedEmail);
                    setLoginPassword('');
                    setShowLogin(true);
                }
                setRegisterEmail('');
            } else {
                const msg = response.data?.msg || 'Registration failed. Please try again.';
                setAuthError(msg);
                toast.error(msg);
            }
        } catch (err) {
            const msg = err.response?.data?.msg || 'Unable to register. Please check that the server is running and try again.';
            setAuthError(msg);
            toast.error(msg);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="root">
            <Header onLoginClick={openLoginModal} onRegisterClick={openRegisterModal} />

            <div className="home-container">
                <div className="explore-container">
                    <div className="explore-title" data-aos="fade-up">{content[currIndex].title}</div>
                    <div className="explore-description" data-aos="fade-up">{content[currIndex].description}</div>
                    {user ? (
                        <div className="cta-group" data-aos="fade-up">
                            <Link to="/globe" className="explore-button cta-wide">Explore Donations</Link>
                            <Link to="/donation-centers" className="explore-button cta-secondary cta-wide">Donation Centres</Link>
                        </div>
                    ) : (
                        <div className="cta-group" data-aos="fade-up">
                            <button type="button" className="explore-button" onClick={openRegisterModal}>Register</button>
                            <button type="button" className="explore-button cta-secondary" onClick={openLoginModal}>Login</button>
                            <Link to="/globe" className="explore-button cta-ghost">Explore</Link>
                        </div>
                    )}
                </div>
                <div className="explore-slider">
                    <div className="images">
                        {content.map((_, index) => {
                            const slide = content[(currIndex + index) % 3];
                            return (
                                <img
                                    key={slide.image}
                                    className={index === 0 ? 'active-image' : 'nonActive-image'}
                                    src={images(`./${slide.image}`)}
                                    data-aos="zoom-in"
                                    alt={slide.title}
                                />
                            );
                        })}
                    </div>
                </div>
            </div>

            {showLogin && !user && (
                <div className="modal" style={{ display: 'flex' }} onClick={closeModal}>
                    <form className="form" onSubmit={onLoginSubmit} onClick={(e) => e.stopPropagation()} noValidate>
                        <div className="form-title">Welcome Back! 🎄</div>
                        <div className="form-subtitle">Log in to add or request winter clothing donations.</div>
                        {authError && <div className="form-error">{authError}</div>}
                        <div className="form-content">
                            <label htmlFor="login-email">Email address</label>
                            <input
                                id="login-email"
                                type="email"
                                placeholder="Enter your email address"
                                autoComplete="email"
                                onChange={(e) => setLoginEmail(e.target.value)}
                                value={loginEmail}
                                required
                            />
                            <label htmlFor="login-password">Password</label>
                            <input
                                id="login-password"
                                type="password"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                onChange={(e) => setLoginPassword(e.target.value)}
                                value={loginPassword}
                                required
                            />
                        </div>
                        <div className="buttons">
                            <button type="submit" className="explore-button" disabled={isSubmitting}>
                                {isSubmitting ? 'Logging in...' : 'Login'}
                            </button>
                            <button type="button" className="explore-button close" onClick={closeModal}>
                                Close
                            </button>
                        </div>
                        <div className="extra-line" onClick={openRegisterModal}>New to Sharity? Create an account</div>
                    </form>
                </div>
            )}

            {showRegister && !user && (
                <div className="modal" style={{ display: 'flex' }} onClick={closeModal}>
                    <form className="form" onSubmit={onRegisterSubmit} onClick={(e) => e.stopPropagation()} noValidate>
                        <div className="form-title">Welcome to Sharity ☃️</div>
                        <div className="form-subtitle">The best Christmas smile you can give :)</div>
                        {authError && <div className="form-error">{authError}</div>}
                        <div className="form-content">
                            <label htmlFor="register-name">Name</label>
                            <input
                                id="register-name"
                                type="text"
                                placeholder="Enter your full name"
                                autoComplete="name"
                                onChange={(e) => setRegisterName(e.target.value)}
                                value={registerName}
                                required
                            />
                            <label htmlFor="register-email">Email address</label>
                            <input
                                id="register-email"
                                type="email"
                                placeholder="Enter your email address"
                                autoComplete="email"
                                onChange={(e) => setRegisterEmail(e.target.value)}
                                value={registerEmail}
                                required
                            />
                            <label htmlFor="register-password">Password</label>
                            <input
                                id="register-password"
                                type="password"
                                placeholder="Create a password"
                                autoComplete="new-password"
                                onChange={(e) => setRegisterPassword(e.target.value)}
                                value={registerPassword}
                                required
                            />
                        </div>
                        <div className="buttons">
                            <button type="submit" className="explore-button" disabled={isSubmitting}>
                                {isSubmitting ? 'Creating...' : 'Register'}
                            </button>
                            <button type="button" className="explore-button close" onClick={closeModal}>
                                Close
                            </button>
                        </div>
                        <div className="extra-line" onClick={openLoginModal}>Already a member? Log in</div>
                    </form>
                </div>
            )}
        </div>
    );
}