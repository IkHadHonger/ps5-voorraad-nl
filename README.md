# PS5 Nederland

Controleert de Nederlandse productpagina’s voor de PS5 Console 1 TB en de Fortnite Flowering Chaos-bundel op een actieve winkelwagenknop en een vermelding van de disksleuf. De melder plaatst geen bestellingen.

Stel de Discord-webhook in als repository secret PS5_WEBHOOK onder Settings → Secrets and variables → Actions. Start daarna PS5 Nederland via Actions → Run workflow voor een statusbericht. Pushes testen alleen de productpagina’s.

Het schema vraagt elke vijf minuten een controle aan. GitHub kan controles vertragen of overslaan. Bij verlies van de cache kan een melding opnieuw verschijnen. Controleer mislukte runs bij Actions. Gebruik Disable workflow om te stoppen.
