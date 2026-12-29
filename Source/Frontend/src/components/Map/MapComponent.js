import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createPinIcon, createPlayerIcon, pinOfCampaign, pinOfTask, pinPopup, setPinDistance, setPlayerHeading } from './mapMarkers';
import { showAlert } from '../../platform/dialog';
import { requestCompassPermission, watchCompass } from '../../platform/compass';
import { getTileStyleConfig } from '../../config/mapTiles';
import './MapComponent.css';

const USER_LOCATION_ZOOM = 18;

const MapComponent = forwardRef(({ stops = [], userLocation = null, hiddenTasks = [], onHiddenTaskClick = null, campaigns = [], onCampaignClick = null, fullScreen = false, mapStyle = 'voyager', showHiddenTasks = true, user = null }, ref) => {
    const mapRef = useRef(null);
    const mapInstance = useRef(null);
    const stopsLayer = useRef(null);
    const pinsLayer = useRef(null);
    const pinsRef = useRef([]); // [{ marker, pin }] on the map now
    const playerRef = useRef(null);
    const headingRef = useRef({ value: null, compass: false });
    const restartCompassRef = useRef(() => {});
    const tileLayerRef = useRef(null);
    const hasInitialViewRef = useRef(false);

    useImperativeHandle(ref, () => ({
        flyToUserLocation: async () => {
            // iOS only opens the compass in answer to a tap, and this button is one
            requestCompassPermission().then((granted) => { if (granted) restartCompassRef.current(); });
            if (mapInstance.current && userLocation?.lat && userLocation?.lng) {
                const currentZoom = mapInstance.current.getZoom();
                const targetZoom = Math.max(currentZoom, USER_LOCATION_ZOOM);
                mapInstance.current.flyTo([userLocation.lat, userLocation.lng], targetZoom, { animate: true, duration: 0.8 });
            } else {
                await showAlert("Vui lòng bật định vị GPS và chờ trong giây lát.");
            }
        },
        flyToLocation: (lat, lon, name) => {
            if (mapInstance.current && lat && lon) {
                const targetZoom = Math.max(mapInstance.current.getZoom(), USER_LOCATION_ZOOM - 2);
                mapInstance.current.flyTo([parseFloat(lat), parseFloat(lon)], targetZoom, { animate: true, duration: 1.2 });
                
                L.popup({ className: 'game-map-popup' })
                    .setLatLng([parseFloat(lat), parseFloat(lon)])
                    .setContent(`<b>${name || 'Địa điểm tìm kiếm'}</b>`)
                    .openOn(mapInstance.current);
            }
        }
    }));

    useEffect(() => {
        if (!mapRef.current || mapInstance.current) return;

        let centerLat = 10.762622;
        let centerLng = 106.660172;
        let initialZoom = 13;

        if (userLocation?.lat && userLocation?.lng) {
            centerLat = userLocation.lat;
            centerLng = userLocation.lng;
            initialZoom = 15;
            hasInitialViewRef.current = true;
        } else if (stops.length > 0) {
            const stopLat = parseFloat(stops[0].latitude);
            const stopLng = parseFloat(stops[0].longitude);
            if (!isNaN(stopLat) && !isNaN(stopLng)) {
                centerLat = stopLat;
                centerLng = stopLng;
                initialZoom = 13;
                hasInitialViewRef.current = true;
            }
        }

        mapInstance.current = L.map(mapRef.current, {
            zoomControl: !fullScreen, // Hide zoom control if full screen for cleaner look
            zoomSnap: 1,
            zoomDelta: 1,
            bounceAtZoomLimits: false,
            zoomAnimation: true,
            fadeAnimation: true,
            markerZoomAnimation: true
        }).setView([centerLat, centerLng], initialZoom);
        const initialTileStyle = getTileStyleConfig(mapStyle);
        tileLayerRef.current = L.tileLayer(initialTileStyle.url, initialTileStyle.options).addTo(mapInstance.current);

        stopsLayer.current = L.layerGroup().addTo(mapInstance.current);
        pinsLayer.current = L.layerGroup().addTo(mapInstance.current);

        setTimeout(() => {
            mapInstance.current?.invalidateSize();
        }, 400);

        return () => {
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
            stopsLayer.current = null;
            pinsLayer.current = null;
            pinsRef.current = [];
            playerRef.current = null;
            tileLayerRef.current = null;
            hasInitialViewRef.current = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fullScreen]); // stops is removed from dependencies to prevent recreating map when stops reference changes

    useEffect(() => {
        if (!mapInstance.current) return;
        if (!hasInitialViewRef.current) {
            if (userLocation?.lat && userLocation?.lng) {
                mapInstance.current.setView([userLocation.lat, userLocation.lng], 15);
                hasInitialViewRef.current = true;
            } else if (stops.length > 0) {
                const stopLat = parseFloat(stops[0].latitude);
                const stopLng = parseFloat(stops[0].longitude);
                if (!isNaN(stopLat) && !isNaN(stopLng)) {
                    mapInstance.current.setView([stopLat, stopLng], 13);
                    hasInitialViewRef.current = true;
                }
            }
        }
    }, [userLocation, stops]);

    useEffect(() => {
        if (!mapInstance.current) return;

        if (tileLayerRef.current) {
            mapInstance.current.removeLayer(tileLayerRef.current);
        }

        const tileStyle = getTileStyleConfig(mapStyle);
        tileLayerRef.current = L.tileLayer(tileStyle.url, tileStyle.options).addTo(mapInstance.current);
        tileLayerRef.current.bringToBack();
    }, [mapStyle]);

    useEffect(() => {
        if (!mapInstance.current || !stopsLayer.current) return;

        stopsLayer.current.clearLayers();
        const nextStop = stops.find((stop) => stop.status === 'PENDING' || stop.status === 'VISITING');

        stops.forEach((stop, index) => {
            if (!stop.latitude || !stop.longitude) return;

            const stopLat = parseFloat(stop.latitude);
            const stopLng = parseFloat(stop.longitude);
            if (Number.isNaN(stopLat) || Number.isNaN(stopLng)) return;

            let markerColor = '#1e90ff';
            let markerStatusClass = '';
            if (stop.status === 'COMPLETED') {
                markerColor = '#2ed573';
                markerStatusClass = 'status-completed';
            } else if (nextStop && stop.stop_id === nextStop.stop_id) {
                markerColor = '#ff9f1a';
                markerStatusClass = 'status-next';
            }

            L.marker([stopLat, stopLng], {
                icon: L.divIcon({
                    className: 'custom-div-icon game-stop-icon',
                    html: `<div class="game-stop-marker ${markerStatusClass}" style="--marker-color:${markerColor};">${index + 1}</div>`,
                    iconSize: [40, 48],
                    iconAnchor: [20, 42],
                }),
            })
                .bindPopup(`<b>${stop.location_name}</b><br/>${stop.arrival_time ? `Đến: ${stop.arrival_time.slice(0, 5)}` : ''}`, {
                    className: 'game-map-popup',
                })
                .addTo(stopsLayer.current);

        });
    }, [stops, fullScreen]);

    // the handlers are new functions on every render; the pins should not be
    const handlersRef = useRef({});
    handlersRef.current = { onHiddenTaskClick, onCampaignClick };

    const lat = Number(userLocation?.lat);
    const lng = Number(userLocation?.lng);
    const located = !!userLocation?.lat && !!userLocation?.lng && Number.isFinite(lat) && Number.isFinite(lng);

    // The player: moves with the GPS instead of being drawn anew
    const playerName = user?.full_name;
    const playerPhoto = user?.avatar_url;
    useEffect(() => {
        if (!mapInstance.current || !located) return undefined;
        const player = L.marker([0, 0], {
            icon: createPlayerIcon({ full_name: playerName, avatar_url: playerPhoto }),
            zIndexOffset: -1000, // pins close by stand in front of the radar
        }).bindPopup('Vị trí của bạn', { className: 'game-map-popup' });
        playerRef.current = player;
        return () => {
            player.remove();
            if (playerRef.current === player) playerRef.current = null;
        };
    }, [located, playerName, playerPhoto, fullScreen]);

    useEffect(() => {
        const player = playerRef.current;
        if (!mapInstance.current || !player || !located) return;
        player.setLatLng([lat, lng]);
        if (!mapInstance.current.hasLayer(player)) player.addTo(mapInstance.current);
        setPlayerHeading(player, headingRef.current.value);
    }, [located, lat, lng, playerName, playerPhoto, fullScreen]);

    // Which way the player faces: the compass, or the direction of travel without one
    useEffect(() => {
        let stop = () => {};
        const start = () => {
            stop();
            stop = watchCompass((heading) => {
                headingRef.current = { value: heading, compass: true };
                setPlayerHeading(playerRef.current, heading);
            });
        };
        restartCompassRef.current = start;
        start();
        return () => stop();
    }, []);

    const travelHeading = userLocation?.heading ?? null;
    useEffect(() => {
        if (headingRef.current.compass) return;
        headingRef.current = { value: travelHeading, compass: false };
        setPlayerHeading(playerRef.current, travelHeading);
    }, [travelHeading, lat, lng]);

    // Chests, tasks and campaigns. The lists are fetched again and again while walking; pins
    // (and an open popup) are only redrawn when something in them really changed.
    const pinsKey = JSON.stringify([showHiddenTasks ? hiddenTasks : [], campaigns]);
    useEffect(() => {
        if (!mapInstance.current || !pinsLayer.current) return;

        pinsLayer.current.clearLayers();
        const put = (item, pin, onClick) => {
            const at = [parseFloat(item.latitude), parseFloat(item.longitude)];
            if (!at[0] || !at[1]) return null;
            const marker = L.marker(at, { icon: createPinIcon(pin) })
                .bindPopup(pinPopup(pin), { className: 'game-map-popup' })
                .on('click', onClick)
                .addTo(pinsLayer.current);
            return { marker, pin };
        };
        const [tasks, active] = JSON.parse(pinsKey);
        pinsRef.current = [
            ...tasks.map((task) => put(task, pinOfTask(task), () => handlersRef.current.onHiddenTaskClick?.(task))),
            ...(active || []).map((campaign) => put(campaign, pinOfCampaign(campaign), () => handlersRef.current.onCampaignClick?.(campaign))),
        ].filter(Boolean);
    }, [pinsKey, fullScreen]);

    // Runs after the effect above, so that new pins get their distance too
    useEffect(() => {
        pinsRef.current.forEach(({ marker, pin }) => {
            setPinDistance(marker, pin, located ? marker.getLatLng().distanceTo([lat, lng]) : NaN);
        });
    }, [located, lat, lng, pinsKey, fullScreen]);

    return (
        <div className={`game-map-shell ${fullScreen ? 'full' : 'card'} map-style-${mapStyle}`}>
            <div className="game-map-frame">
                <div ref={mapRef} className="game-map-canvas" />
            </div>
        </div>
    );
});

export default MapComponent;
