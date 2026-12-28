// Photo of a place on its card. Uses the photo sent with the trip, then the ones stored
// for the location; until one has loaded (or when there is none) it shows the 3D model.
import React, { useEffect, useState } from 'react';
import { getLocationFallbackImages } from '../../services/locationImageService';

const photos = new Map(); // location_id → Promise<url[]>

const photosOf = (id) => {
    if (!photos.has(id)) photos.set(id, getLocationFallbackImages(id).then((list) => list.map((p) => p.url)));
    return photos.get(id);
};

const StopThumb = ({ stop, model, load, children }) => {
    const own = stop.image_url || stop.cover_image || null;
    const [found, setFound] = useState([]);
    const [failed, setFailed] = useState([]);
    const [loaded, setLoaded] = useState(null);
    const url = [own, ...found].find((u) => u && !failed.includes(u)) || null;

    useEffect(() => {
        if (!load || url || !stop.location_id) return undefined;
        let alive = true;
        photosOf(stop.location_id).then((list) => { if (alive && list.length) setFound(list); });
        return () => { alive = false; };
    }, [load, url, stop.location_id]);

    return (
        <span className="cd-card__photo">
            {model && loaded !== url && <img className="is-model" src={model} alt="" />}
            {url && <img className={loaded === url ? 'is-in' : ''} src={url} alt="" loading="lazy" onLoad={() => setLoaded(url)} onError={() => setFailed((f) => [...f, url])} />}
            {children}
        </span>
    );
};

export default StopThumb;
