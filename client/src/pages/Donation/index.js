import React from 'react';
import Header from '../../components/header/index.js';
import './styles.css';

const CENTERS = [
    {
        name: 'SADS India',
        region: 'India',
        image: 'https://sadsindia.org/wp-content/themes/fusion/images/hero/happy_children_SADS_1920x800.jpg',
        website: 'https://sadsindia.org/',
        note: 'Clothing and essentials donation organization listed in Sharity demo data. Check their official website for current drop-off addresses and pickup options.'
    },
    {
        name: 'Free The Girls',
        region: 'International',
        image: 'https://images.squarespace-cdn.com/content/v1/58226849579fb3c9af3a5dc2/1638791384108-TYIBAQANOW6MUNWQRSUT/image-asset.jpeg?format=500w',
        website: 'https://freethegirls.org/',
        note: 'Clothing donation organization listed in Sharity demo data. Visit their official website for verified drop-off locations and contact details.'
    },
    {
        name: 'American Red Cross',
        region: 'United States',
        image: 'https://cf.ltkcdn.net/charity/images/orig/261294-1600x1030-american-red-cross.jpg',
        website: 'https://www.redcross.org/',
        note: 'Humanitarian organization listed in Sharity demo data. Check their official website or maps link for local chapters and accepted donations.'
    },
    {
        name: 'Goodwill',
        region: 'North America & International',
        image: 'https://www.goodwill.org/wp-content/webp-express/webp-images/uploads/2019/06/Donations-Optz.jpg.webp',
        website: 'https://www.goodwill.org/donate/donate-stuff/',
        note: 'Donation centres accepting clothing and household goods. Use the maps link to locate the nearest drop-off centre and check hours on the official site.'
    },
    {
        name: 'One Warm Coat',
        region: 'United States',
        image: 'https://247ry83y5zt12d9jx511ktx3-wpengine.netdna-ssl.com/wp-content/uploads/sites/106/2021/12/image-850x479.jpg',
        website: 'https://www.onewarmcoat.org/',
        note: 'Winter coat donation program listed in Sharity demo data. Visit their official website to find active coat drives and drop-off points.'
    },
    {
        name: 'Planet Aid',
        region: 'United States',
        image: 'https://nmcdn.io/e186d21f8c7946a19faed23c3da2f0da/8ed2672177464f2e9b193130d1000c50/files/blogs_2015/DSCF1487-process-s400x302.JPG',
        website: 'https://www.planetaid.org/',
        note: 'Clothing collection and recycling organization listed in Sharity demo data. Verify bin locations on their official website.'
    },
    {
        name: 'Uday Foundation',
        region: 'New Delhi, India',
        image: 'https://pbs.twimg.com/media/CoXpTGCWYAAAFX-.jpg',
        website: 'https://www.udayfoundation.org/delhi-donate-old-clothes/',
        note: 'Listed in Sharity demo data for clothing donations in Delhi. Confirm current address and drop-off timings on their official website.'
    },
    {
        name: 'AASHI Foundation',
        region: 'India',
        image: 'https://www.streenews.com/wp-content/uploads/2018/06/Rupam-3-415x280.jpg',
        website: 'https://ashiindia.org/',
        note: 'Organization listed in Sharity demo data. Visit their official website for verified contact information and donation instructions.'
    },
    {
        name: 'Goonj',
        region: 'India',
        image: 'https://res.cloudinary.com/dwzmsvp7f/image/fetch/q_75,f_auto,w_1316/https%3A%2F%2Fmedia.insider.in%2Fimage%2Fupload%2Fc_crop%2Cg_custom%2Fv1638965871%2Fdkqfcubieyjmotnc3gum.jpg',
        website: 'https://goonj.org/',
        note: 'Listed in Sharity demo data for winter clothing and relief drives across India. Check dropping centre details on their official website.'
    },
    {
        name: 'Clothes Box Foundation',
        region: 'India',
        image: 'https://imgstaticcontent.lbb.in/lbbnew/wp-content/uploads/2017/10/25131609/251017_ClothesBoxFoundation_04.jpg',
        website: 'https://www.clothesboxfoundation.org/',
        note: 'Clothing donation organization listed in Sharity demo data. Confirm drop-off locations and contact details on their official website.'
    }
];

function getMapsUrl(centre) {
    const query = `${centre.name} ${centre.region} donation center`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function CentreImage({ src, alt, className }) {
    const [failed, setFailed] = React.useState(false);

    if (failed || !src) {
        return (
            <div className={`${className} centre-image-fallback`} role="img" aria-label={alt}>
                <span>💙</span>
                <small>{alt}</small>
            </div>
        );
    }

    return (
        <img
            className={className}
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
        />
    );
}

export default function Donation() {
    const [selectedCentre, setSelectedCentre] = React.useState(null);

    return (
        <div className="donation-page">
            <Header />
            <div className="donation-hero">
                <h1>Donation Centres</h1>
                <p>Click any centre below to view details, visit its official website, or search for directions on Google Maps.</p>
                <span className="demo-badge">Existing Sharity directory — verify exact street addresses on each official site</span>
            </div>

            <div className="centers">
                {CENTERS.map((centre) => (
                    <button
                        key={centre.name}
                        type="button"
                        className="centre"
                        onClick={() => setSelectedCentre(centre)}
                    >
                        <CentreImage className="centre-image" src={centre.image} alt={centre.name} />
                        <div className="centre-body">
                            <div className="centre-name">{centre.name} 💙</div>
                            <div className="centre-region">📍 {centre.region}</div>
                            <div className="centre-cta">View Details →</div>
                        </div>
                    </button>
                ))}
            </div>

            {selectedCentre && (
                <div className="modal" style={{ display: 'flex' }} onClick={() => setSelectedCentre(null)}>
                    <div className="centre-modal" onClick={(e) => e.stopPropagation()}>
                        <CentreImage
                            className="centre-modal-image"
                            src={selectedCentre.image}
                            alt={selectedCentre.name}
                        />
                        <div className="centre-modal-content">
                            <h2>{selectedCentre.name} 💙</h2>
                            <div className="centre-modal-row">
                                <strong>Location / Region:</strong> {selectedCentre.region}
                            </div>
                            <div className="centre-modal-row">
                                <strong>Address &amp; Contact:</strong>{' '}
                                <span>Not stored in the local database — please confirm on the official website or via Google Maps.</span>
                            </div>
                            <div className="centre-modal-row">
                                <strong>Official Website:</strong>{' '}
                                <a href={selectedCentre.website} target="_blank" rel="noopener noreferrer">
                                    {selectedCentre.website}
                                </a>
                            </div>
                            <p className="centre-modal-note">{selectedCentre.note}</p>
                            <div className="buttons">
                                <a
                                    className="explore-button"
                                    href={getMapsUrl(selectedCentre)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    📍 Directions / Maps
                                </a>
                                <a
                                    className="explore-button cta-secondary"
                                    href={selectedCentre.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Visit Website ↗
                                </a>
                                <button
                                    type="button"
                                    className="explore-button close"
                                    onClick={() => setSelectedCentre(null)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}