import { Component, ElementRef, OnDestroy, afterNextRender, effect, input, viewChild } from '@angular/core';
import * as L from 'leaflet';
import { Instituicao } from '../models/instituicao';

const CENTRO_DE_MANAUS: L.LatLngTuple = [-3.0665, -60.0117];

/**
 * Mapa das ONGs e clínicas com Leaflet e OpenStreetMap: não precisa de chave de API.
 * Os marcadores são círculos (verde para ONG, latão para clínica), sem imagens extras.
 */
@Component({
  selector: 'app-mapa-instituicoes',
  template: `
    <div #mapa class="mapa" role="region" aria-label="Mapa das instituições"></div>
    <p class="legenda">
      <span class="ponto ong"></span> ONG
      <span class="ponto clinica"></span> Clínica veterinária
      <span class="nota">As mesmas instituições estão na lista, para quem não usa o mapa.</span>
    </p>
  `,
  styles: `
    .mapa {
      height: 380px;
      border-radius: var(--raio);
      border: 1px solid var(--linha);
      z-index: 0;
    }
    .legenda {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.4rem 0.75rem;
      font-size: 0.92rem;
      color: var(--pedra);
    }
    .ponto {
      width: 0.85rem;
      height: 0.85rem;
      border-radius: 50%;
      display: inline-block;
    }
    .ong {
      background: #1f5c45;
    }
    .clinica {
      background: #c58b2a;
    }
    .nota {
      flex-basis: 100%;
    }
  `,
})
export class MapaInstituicoes implements OnDestroy {
  readonly instituicoes = input.required<Instituicao[]>();
  private readonly elemento = viewChild.required<ElementRef<HTMLElement>>('mapa');
  private mapa?: L.Map;
  private camada = L.layerGroup();

  constructor() {
    afterNextRender(() => {
      this.mapa = L.map(this.elemento().nativeElement, { scrollWheelZoom: false }).setView(CENTRO_DE_MANAUS, 11);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; colaboradores do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(this.mapa);
      this.camada.addTo(this.mapa);
      this.desenhar();
    });
    effect(() => {
      this.instituicoes();
      this.desenhar();
    });
  }

  private desenhar(): void {
    if (!this.mapa) return;
    this.camada.clearLayers();
    const pontos: L.LatLngTuple[] = [];
    for (const instituicao of this.instituicoes()) {
      if (instituicao.latitude == null || instituicao.longitude == null) continue;
      const posicao: L.LatLngTuple = [instituicao.latitude, instituicao.longitude];
      pontos.push(posicao);
      const cor = instituicao.tipo === 'ong' ? '#1f5c45' : '#c58b2a';
      L.circleMarker(posicao, { radius: 9, color: '#ffffff', weight: 2, fillColor: cor, fillOpacity: 1 })
        .bindPopup(`<strong>${escapar(instituicao.nome)}</strong><br>${escapar(instituicao.bairro ?? '')}`)
        .addTo(this.camada);
    }
    if (pontos.length > 1) this.mapa.fitBounds(pontos, { padding: [30, 30], maxZoom: 13 });
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }
}

function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (caractere) => `&#${caractere.charCodeAt(0)};`);
}
