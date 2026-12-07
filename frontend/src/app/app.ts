import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AcessibilidadeService } from './core/acessibilidade/acessibilidade.service';
import { BarraAcessibilidade } from './core/layout/barra-acessibilidade';
import { Cabecalho } from './core/layout/cabecalho';
import { Rodape } from './core/layout/rodape';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BarraAcessibilidade, Cabecalho, Rodape],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  constructor() {
    // Aplica logo na abertura o tamanho de texto e o contraste escolhidos na visita anterior
    inject(AcessibilidadeService);
  }
}
