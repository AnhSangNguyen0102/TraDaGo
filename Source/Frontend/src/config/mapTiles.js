// Shared raster tile sources for every Leaflet map in the app.
// All of these work without an API key. (CARTO basemaps now return an
// "API KEY REQUIRED" placeholder image, so they must not be used.)

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const ESRI_ATTRIBUTION = 'Tiles &copy; Esri';

export const TILE_STYLES = {
    voyager: {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        options: {
            attribution: OSM_ATTRIBUTION,
            maxNativeZoom: 19,
            maxZoom: 20,
        },
    },
    satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        options: {
            attribution: `${ESRI_ATTRIBUTION} &mdash; Maxar, Earthstar Geographics`,
            maxNativeZoom: 19,
            maxZoom: 20,
        },
    },
    traffic: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        options: {
            attribution: `${ESRI_ATTRIBUTION} &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors`,
            maxNativeZoom: 16,
            maxZoom: 20,
        },
    },
};

export const getTileStyleConfig = (mapStyle) => TILE_STYLES[mapStyle] || TILE_STYLES.voyager;
