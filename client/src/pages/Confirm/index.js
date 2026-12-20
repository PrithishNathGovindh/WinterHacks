import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';
import Header from '../../components/header/index.js';
import { API_URL } from '../../config';
import 'react-toastify/dist/ReactToastify.css';

export default function Confirm() {
    const [searchParams] = useSearchParams();
    const id = searchParams.get('userId');
    const [status, setStatus] = React.useState('loading');
    const [message, setMessage] = React.useState('Verifying your email address...');

    React.useEffect(() => {
        let active = true;
        if (!id) {
            setStatus('error');
            setMessage('Missing verification ID. Please use the link from your email.');
            return;
        }

        (async () => {
            try {
                const response = await axios.post(`${API_URL}/confirm`, { userId: id });
                if (!active) return;
                if (response.status >= 200 && response.status < 300 && response.data.success) {
                    setStatus('success');
                    setMessage(response.data.msg || 'Your email has been verified! Log in to explore winter clothing donations.');
                    toast.success(response.data.msg || 'Email verified successfully!');
                } else {
                    const msg = response.data?.msg || 'Verification failed.';
                    setStatus('error');
                    setMessage(msg);
                    toast.error(msg);
                }
            } catch (err) {
                if (!active) return;
                const msg = err.response?.data?.msg || 'Could not verify your email. Please try again.';
                setStatus('error');
                setMessage(msg);
                toast.error(msg);
            }
        })();

        return () => {
            active = false;
        };
    }, [id]);

    return (
        <div className="root">
            <Header />
            <div className="confirm">
                <div>{status === 'loading' ? '⏳' : status === 'success' ? '✅' : '⚠️'}</div>
                <div>{message}</div>
                <div className="buttons">
                    <Link to="/?auth=login" className="explore-button">Go to Login</Link>
                    <Link to="/" className="explore-button cta-secondary">Home</Link>
                </div>
            </div>
        </div>
    );
}