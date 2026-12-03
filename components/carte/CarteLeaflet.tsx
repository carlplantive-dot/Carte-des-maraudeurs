"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster";
import { htmlEpingle, htmlPastille } from "@/lib/marqueurs";
import { CENTRE_COEUR, LIMITES_CARTE } from "@/lib/zone";
import { Lieu } from "@/components/carte/lieux";

interface Props {
  lieux: Lieu[];
  selection: string | null;
  onSelection: (cle: string | null) => void;
  position: [number, number] | null;
  /** Incrémenté pour recadrer la carte sur les lieux affichés. */
  recadrage: number;
}

function icone(lieu: Lieu, selectionne: boolean): L.DivIcon {
  if (lieu.type === "besoin") {
    return L.divIcon({
      html: htmlPastille(lieu.couleur, lieu.icone),
      className: "marqueur-cdp",
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
  }
  const taille = selectionne ? 44 : 36;
  const hauteur = Math.round(taille * 1.22);
  return L.divIcon({
    html: htmlEpingle({ couleur: lieu.couleur, icone: lieu.icone, selectionne }),
    className: "marqueur-cdp",
    iconSize: [taille, hauteur],
    iconAnchor: [taille / 2, hauteur - 1],
  });
}

export default function CarteLeaflet({ lieux, selection, onSelection, position, recadrage }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<L.Map | null>(null);
  const grappes = useRef<L.MarkerClusterGroup | null>(null);
  const marqueurs = useRef(new Map<string, { marqueur: L.Marker; lieu: Lieu }>());
  const marqueurPosition = useRef<L.Marker | null>(null);
  const selectionAffichee = useRef<string | null>(null);
  const rappelSelection = useRef(onSelection);

  useEffect(() => {
    rappelSelection.current = onSelection;
  });

  // Création de la carte, une seule fois.
  useEffect(() => {
    if (!conteneur.current) return;
    const registre = marqueurs.current;
    const [[sud, ouest], [nord, est]] = LIMITES_CARTE;
    const map = L.map(conteneur.current, {
      center: CENTRE_COEUR,
      zoom: 15,
      minZoom: 13,
      maxZoom: 19,
      zoomControl: false,
      maxBounds: L.latLngBounds([sud - 0.03, ouest - 0.05], [nord + 0.03, est + 0.05]),
    });
    L.control.zoom({ position: "bottomright", zoomInTitle: "Zoomer", zoomOutTitle: "Dézoomer" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      className: "tuiles-douces",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const groupe = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 38,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: (grappe) =>
        L.divIcon({
          html: `<div class="grappe-cdp">${grappe.getChildCount()}</div>`,
          className: "marqueur-cdp",
          iconSize: [40, 40],
        }),
    });
    map.addLayer(groupe);
    map.on("click", () => rappelSelection.current(null));

    carte.current = map;
    grappes.current = groupe;
    return () => {
      map.remove();
      carte.current = null;
      grappes.current = null;
      registre.clear();
      marqueurPosition.current = null;
    };
  }, []);

  // Marqueurs : reconstruits quand la liste filtrée change.
  useEffect(() => {
    const groupe = grappes.current;
    if (!groupe) return;
    groupe.clearLayers();
    marqueurs.current.clear();
    const nouveaux: L.Marker[] = [];
    for (const lieu of lieux) {
      if (lieu.lat === undefined || lieu.lng === undefined) continue;
      const selectionne = lieu.cle === selectionAffichee.current;
      const marqueur = L.marker([lieu.lat, lieu.lng], {
        icon: icone(lieu, selectionne),
        title: lieu.titre,
        alt: lieu.titre,
        riseOnHover: true,
        zIndexOffset: selectionne ? 1000 : lieu.type === "besoin" ? 500 : 0,
      });
      marqueur.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        rappelSelection.current(lieu.cle);
      });
      marqueurs.current.set(lieu.cle, { marqueur, lieu });
      nouveaux.push(marqueur);
    }
    groupe.addLayers(nouveaux);
  }, [lieux]);

  // Mise en avant du lieu sélectionné.
  useEffect(() => {
    const precedent = selectionAffichee.current ? marqueurs.current.get(selectionAffichee.current) : undefined;
    if (precedent) {
      precedent.marqueur.setIcon(icone(precedent.lieu, false));
      precedent.marqueur.setZIndexOffset(precedent.lieu.type === "besoin" ? 500 : 0);
    }
    selectionAffichee.current = selection;
    const actuel = selection ? marqueurs.current.get(selection) : undefined;
    if (!actuel || !grappes.current || !carte.current) return;
    actuel.marqueur.setIcon(icone(actuel.lieu, true));
    actuel.marqueur.setZIndexOffset(1000);
    const map = carte.current;
    grappes.current.zoomToShowLayer(actuel.marqueur, () => {
      const cible = actuel.marqueur.getLatLng();
      // Sur mobile, la fiche occupe le bas de l'écran : on remonte un peu le point.
      const decalage = map.getSize().y > 0 && window.innerWidth < 1024 ? map.getSize().y * 0.18 : 0;
      const point = map.project(cible, map.getZoom()).add([0, decalage]);
      map.panTo(map.unproject(point, map.getZoom()), { animate: true });
    });
  }, [selection]);

  // Position du visiteur.
  useEffect(() => {
    const map = carte.current;
    if (!map) return;
    if (!position) {
      marqueurPosition.current?.remove();
      marqueurPosition.current = null;
      return;
    }
    if (!marqueurPosition.current) {
      marqueurPosition.current = L.marker(position, {
        icon: L.divIcon({ html: '<div class="position-cdp"></div>', className: "marqueur-cdp", iconSize: [18, 18] }),
        title: "Vous êtes ici",
        zIndexOffset: 2000,
        keyboard: false,
      }).addTo(map);
    } else {
      marqueurPosition.current.setLatLng(position);
    }
    map.flyTo(position, Math.max(map.getZoom(), 16), { duration: 0.8 });
  }, [position]);

  // Recadrage sur l'ensemble des lieux affichés.
  useEffect(() => {
    const map = carte.current;
    if (!map || recadrage === 0) return;
    const points = lieux.filter((l) => l.lat !== undefined && l.lng !== undefined).map((l) => [l.lat!, l.lng!] as [number, number]);
    if (points.length === 0) map.setView(CENTRE_COEUR, 15);
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 17 });
    // Seul un nouveau recadrage déclenche l'effet, pas chaque changement de liste.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recadrage]);

  return <div ref={conteneur} className="h-full w-full" role="application" aria-label="Carte des initiatives solidaires" />;
}
