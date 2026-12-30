import React from 'react';
import {createRoot} from 'react-dom/client';
import Page from '../app/page';
import '../app/globals.css';
import '../app/inventory.css';
createRoot(document.getElementById('root')!).render(<Page/>);
