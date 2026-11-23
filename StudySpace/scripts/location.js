// Checks whether the browser support geolocation, Requests longitude & latitude coordinates
if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition((position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
    });
}