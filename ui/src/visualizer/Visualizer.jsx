import React, { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import AudioVisualizer from './AudioVisualizer';
import './visualizer.css';
import { useHistory } from 'react-router-dom';
import ArrowBackIcon from '@material-ui/icons/ArrowBack';
import { IconButton } from '@material-ui/core';

const Visualizer = () => {
    const audioInstance = useSelector(state => state.player.audioInstance);
    const visualizerRef = useRef(null);
    const history = useHistory();

    useEffect(() => {
        if (audioInstance && !visualizerRef.current) {
            visualizerRef.current = new AudioVisualizer(audioInstance);
        }
    }, [audioInstance]);

    return (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'black' }}>
            <IconButton
                onClick={() => history.goBack()}
                style={{ position: 'absolute', top: 20, left: 20, zIndex: 200, color: 'white' }}
            >
                <ArrowBackIcon />
            </IconButton>
            <canvas id="visualizer-canvas" className="gpu-accelerated"></canvas>
            <div id="three-container"></div>
            <aside id="sidebar" style={{ transform: 'translateX(0)', visibility: 'visible' }}>
                <header className="sidebar-header">
                    <h1 className="logo">Visualizador</h1>
                </header>
                <div className="nav-container">
                    <div className="tab-panels" style={{'padding-top': '5rem'}}>
                        <div className="tab-panel active" data-panel="visualizer">
                            <div className="form-group">
                                <label className="form-label">Estilo de Visualização</label>
                                <div className="selection-control">
                                    <button className="selection-btn" id="prev-viz" aria-label="Visualização anterior">
                                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
                                        </svg>
                                    </button>
                                    <span className="selection-label" id="viz-name">Ondas</span>
                                    <button className="selection-btn" id="next-viz" aria-label="Próxima visualização">
                                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Tema de Cores</label>
                                <div className="selection-control">
                                    <button className="selection-btn" id="prev-theme" aria-label="Tema anterior">
                                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/>
                                        </svg>
                                    </button>
                                    <span className="selection-label" id="theme-name">Padrão</span>
                                    <button className="selection-btn" id="next-theme" aria-label="Próximo tema">
                                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>
        </div>
    );
};

export default Visualizer;
