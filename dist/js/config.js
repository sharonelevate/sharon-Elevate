/* Sharon Elevate: editable runtime settings.
   Fill these in when you have them. Nothing here is invented. */
window.SE_CONFIG = {
  // Form backend endpoint (Formspree, Web3Forms, Basin, your own API...). Must accept a JSON POST.
  // While this is empty the form validates but will NOT pretend to send anything.
  formEndpoint: "",
  // Endpoint for the client feedback form on /testimonials/. Leave empty to reuse formEndpoint.
  // Submissions arrive in your inbox via the form service; they are NOT published automatically.
  testimonialEndpoint: "",
  // Public contact email (used for the mailto fallback and for links marked data-email).
  email: "hello@your-domain.com",
  // WhatsApp number in international format, digits only, e.g. "15551234567". Leave empty until you have one.
  whatsapp: ""
};
