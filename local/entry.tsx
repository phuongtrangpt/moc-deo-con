import React from 'react';
import {createRoot} from 'react-dom/client';
import Page from '../app/page';
import CertGuide from '../components/cert-guide';
import {preferSecure} from '../lib/secure-page';
import '../app/globals.css';
import '../app/inventory.css';
const show=(page:React.ReactNode)=>createRoot(document.getElementById('root')!).render(page);
if(location.pathname==='/chung-chi')show(<CertGuide/>);else preferSecure().then(moving=>{if(!moving)show(<Page/>)});
