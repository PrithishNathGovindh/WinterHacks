import './styles.css';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import loggedInUser from '../../services/auth.service';

export default function Header({ onLoginClick, onRegisterClick }) {
    const user = loggedInUser();
    const location = useLocation();
    const navigate = useNavigate();

    const isDark = location.pathname !== '/' && location.pathname !== '/donation-centers';

    function logout() {
        localStorage.removeItem('user');
        toast.info('You have been logged out.');
        navigate('/');
        window.location.reload();
    }

    function handleLogin() {
        if (onLoginClick) {
            onLoginClick();
        } else {
            navigate('/?auth=login');
        }
    }

    function handleRegister() {
        if (onRegisterClick) {
            onRegisterClick();
        } else {
            navigate('/?auth=register');
        }
    }

    const linkClass = (path) => {
        const base = isDark ? 'link-dark' : 'link';
        return location.pathname === path ? `${base} active-link` : base;
    };

    return (
        <div className={isDark ? 'header-container-dark' : 'header-container'}>
            <Link to="/" className={isDark ? 'logo-dark' : 'logo'} style={{ textDecoration: 'none' }}>
                Sharity
            </Link>
            <div className={isDark ? 'links-dark' : 'links'}>
                <Link to="/" className={linkClass('/')}>Home</Link>
                <Link to="/globe" className={linkClass('/globe')}>Explore</Link>
                <Link to="/donation-centers" className={linkClass('/donation-centers')}>Donation Centres</Link>
            </div>
            {user ? (
                <div className={isDark ? 'auth-actions-dark' : 'auth-actions'}>
                    <span className={isDark ? 'greeting-dark' : 'greeting'}>
                        Hi, {user.name ? user.name.split(' ')[0] : 'Member'}
                    </span>
                    <button type="button" className={isDark ? 'header-btn-dark' : 'header-btn'} onClick={logout}>
                        Logout
                    </button>
                </div>
            ) : (
                <div className={isDark ? 'auth-actions-dark' : 'auth-actions'}>
                    <button type="button" className={isDark ? 'header-btn-dark' : 'header-btn'} onClick={handleLogin}>
                        Login
                    </button>
                    <button
                        type="button"
                        className={isDark ? 'header-btn-primary' : 'header-btn-primary'}
                        onClick={handleRegister}
                    >
                        Register
                    </button>
                </div>
            )}
        </div>
    );
}