import { Link } from "react-router-dom";
import { ArrowLeft, Scale, Shield } from "lucide-react";

const Legal = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-start gap-3 sm:items-center">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary to-primary/80 shrink-0">
              <Scale className="h-8 w-8 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground break-words">
                Impressum & Datenschutz
              </h1>
              <p className="text-sm text-muted-foreground break-words">
                Rechtliche Informationen zum Digitalen Personalkostenrechner
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Zurück zum Rechner
        </Link>

        <div className="space-y-8 max-w-3xl">
          <section className="p-6 rounded-lg bg-card border border-border shadow-sm">
            <div className="flex items-start gap-3 mb-4">
              <Scale className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <h2 className="font-semibold text-foreground text-lg">Impressum</h2>
            </div>
            <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
              <p>
                <strong className="text-foreground">Angaben gemäß § 5 DDG</strong>
              </p>
              <address className="not-italic">
                <p className="font-medium text-foreground">Melisa Mustafovic-Brüstle</p>
                <p>Kaiserstuhlstraße 26</p>
                <p>79106 Freiburg</p>
                <p>Deutschland</p>
              </address>
              <p>
                <strong className="text-foreground">Kontakt:</strong><br />
                E-Mail: <a href="mailto:melisamustafovic@googlemail.com" className="text-primary hover:underline">melisamustafovic@googlemail.com</a>
              </p>
              <p>
                <strong className="text-foreground">Haftung für Inhalte</strong>
              </p>
              <p>
                Die Inhalte dieser App werden mit größtmöglicher Sorgfalt erstellt. Für die Richtigkeit,
                Vollständigkeit und Aktualität der berechneten Tarifdaten und Ergebnisse wird jedoch keine
                Gewähr übernommen. Die Berechnungen dienen ausschließlich der Orientierung und ersetzen
                keine verbindliche Auskunft der Personalabteilung oder des zuständigen Tarifvertragswerks.
              </p>
              <p>
                <strong className="text-foreground">Haftung für Links</strong>
              </p>
              <p>
                Diese App enthält keine externen Links zu Websites Dritter.
              </p>
              <p>
                <strong className="text-foreground">Streitbeilegung</strong>
              </p>
              <p>
                Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:
                <a
                  href="https://ec.europa.eu/consumers/odr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline ml-1"
                >
                  https://ec.europa.eu/consumers/odr/
                </a>
                .<br />
                Wir sind weder verpflichtet noch bereit, an einem Streitbeilegungsverfahren vor einer
                Verbraucherschlichtungsstelle teilzunehmen.
              </p>
            </div>
          </section>

          <section className="p-6 rounded-lg bg-card border border-border shadow-sm">
            <div className="flex items-start gap-3 mb-4">
              <Shield className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <h2 className="font-semibold text-foreground text-lg">Datenschutz</h2>
            </div>
            <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
              <p>
                <strong className="text-foreground">Verantwortliche für die Datenverarbeitung</strong>
              </p>
              <address className="not-italic">
                <p className="font-medium text-foreground">Melisa Mustafovic-Brüstle</p>
                <p>Kaiserstuhlstraße 26</p>
                <p>79106 Freiburg</p>
                <p>Deutschland</p>
                <p>
                  E-Mail:{" "}
                  <a href="mailto:melisamustafovic@googlemail.com" className="text-primary hover:underline">
                    melisamustafovic@googlemail.com
                  </a>
                </p>
              </address>
              <p>
                <strong className="text-foreground">Datenverarbeitung in dieser App</strong>
              </p>
              <p>
                Dieser Rechner führt alle Berechnungen lokal in deinem Browser aus. Die von dir eingegebenen
                Werte (z. B. Tarifgruppe, Stufe, Beschäftigungsumfang) werden nicht an Server übermittelt,
                nicht gespeichert und nicht ausgelesen. Sobald du die App schließt, sind die Eingaben nicht
                mehr vorhanden.
              </p>
              <p>
                <strong className="text-foreground">Hosting</strong>
              </p>
              <p>
                Die App wird über Lovable Cloud gehostet, das die technische Infrastruktur (Server, Bereitstellung
                und Auslieferung der Webseite) bereitstellt. Beim Aufruf der App werden technisch notwendige
                Daten wie IP-Adresse, Browsertyp, Betriebssystem und Zeitpunkt des Zugriffs zur Bereitstellung
                der Seite verarbeitet. Eine Anmeldung oder Profilbildung ist nicht erforderlich.
              </p>
              <p>
                <strong className="text-foreground">Cookies und Tracking</strong>
              </p>
              <p>
                Diese App verwendet keine Tracking-Cookies, keine Analyse-Tools (z. B. Google Analytics) und
                keine Werbetechnologien. Es werden keine Cookies zu Marketing- oder Profilingzwecken gesetzt.
              </p>
              <p>
                <strong className="text-foreground">Weitergabe von Daten</strong>
              </p>
              <p>
                Eine Weitergabe deiner Eingaben oder personenbezogenen Daten an Dritte findet nicht statt,
                soweit dies nicht zur technischen Bereitstellung der App erforderlich ist.
              </p>
              <p>
                <strong className="text-foreground">Deine Rechte</strong>
              </p>
              <p>
                Du hast jederzeit das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der
                Verarbeitung, Datenübertragbarkeit und Widerspruch gegen die Verarbeitung deiner
                personenbezogenen Daten. Kontaktiere uns hierzu einfach per E-Mail.
              </p>
              <p>
                <strong className="text-foreground">Stand</strong>
              </p>
              <p>Juli 2026</p>
            </div>
          </section>
        </div>

        <footer className="mt-12 pt-8 border-t border-border">
          <div className="text-center text-sm text-muted-foreground">
            <p className="mb-2">
              <Link to="/" className="text-primary hover:underline">
                Zurück zum Digitalen Personalkostenrechner
              </Link>
            </p>
            <p className="text-xs">
              Tarifdaten basieren auf den offiziellen Tarifverträgen TV-L und TV-Ärzte für das Jahr 2026.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Legal;
