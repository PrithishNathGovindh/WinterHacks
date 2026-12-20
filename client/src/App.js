import React, { useEffect } from 'react';
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import AOS from "aos";
import "aos/dist/aos.css";

import Home from "./pages/Home/index";
import Globe from "./pages/Globe/index";
import Donation from "./pages/Donation/index";
import Confirm from "./pages/Confirm/index";

function App() {
    useEffect(() => {
        AOS.init({
            duration: 800,
            easing: 'ease',
            once: false
        });
    }, []);

    return (
        <>
            <ToastContainer
                position="top-right"
                autoClose={4000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
            />
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/globe" element={<Globe />} />
                    <Route path="/confirm" element={<Confirm />} />
                    <Route path="/donation-centers" element={<Donation />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </>
    );
}

export default App;