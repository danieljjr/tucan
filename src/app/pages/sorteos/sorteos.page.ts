import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { logoWhatsapp, trophy, trophyOutline, calendarOutline, cartOutline, pricetag, chevronDown } from 'ionicons/icons';
import { forkJoin } from 'rxjs';
import { RaffleService } from 'src/app/core/services/raffle.service';
import { ApiPrizeEntry, Raffle, RaffleType, WinningType } from 'src/app/models/raffle.models';
import { TucanDatePipe } from 'src/app/shared/pipes/tucan-date.pipe';

interface RaffleGroup {
  typeUuid: string;
  typeName: string;
  raffles: Raffle[];
}

@Component({
  selector: 'app-sorteos',
  standalone: true,
  imports: [CommonModule, IonicModule, TucanDatePipe],
  templateUrl: './sorteos.page.html',
  styleUrls: ['./sorteos.page.scss'],
})
export class SorteosPage implements OnInit {
  groups: RaffleGroup[] = [];
  loading = true;

  private winningTypes: WinningType[] = [];
  private collapsed = new Set<string>();

  // TODO: Reemplazar con teléfono del cajero asignado al usuario cuando esté disponible en el API
  private readonly cashierPhone = '50600000000';

  constructor(private raffleSvc: RaffleService) {
    addIcons({ logoWhatsapp, trophy, trophyOutline, calendarOutline, cartOutline, pricetag, chevronDown });
  }

  ngOnInit(): void {
    forkJoin({
      winningTypes: this.raffleSvc.ensureWinningTypes(),
      raffleTypes:  this.raffleSvc.ensureRaffleTypes(),
      raffles:      this.raffleSvc.getRaffles(),
    }).subscribe({
      next: ({ winningTypes, raffleTypes, raffles }) => {
        this.winningTypes = winningTypes;
        this.groups = this.buildGroups(raffles, raffleTypes);
        this.loading = false;
      },
      error: () => { this.loading = false; },
    });
  }

  /** Agrupa los sorteos por tipo, resolviendo el nombre del tipo */
  private buildGroups(raffles: Raffle[], types: RaffleType[]): RaffleGroup[] {
    const nameByUuid = new Map(types.map(t => [t.uuid, t.type]));
    const map = new Map<string, RaffleGroup>();

    for (const raffle of raffles) {
      const uuid = raffle.type ?? 'sin-tipo';
      if (!map.has(uuid)) {
        map.set(uuid, {
          typeUuid: uuid,
          typeName: nameByUuid.get(uuid) ?? 'Otros sorteos',
          raffles: [],
        });
      }
      map.get(uuid)!.raffles.push(raffle);
    }

    return Array.from(map.values());
  }

  toggleGroup(uuid: string): void {
    if (this.collapsed.has(uuid)) this.collapsed.delete(uuid);
    else this.collapsed.add(uuid);
  }

  isCollapsed(uuid: string): boolean {
    return this.collapsed.has(uuid);
  }

  /** Premios ordenados por order (1 = premio mayor primero) */
  sortedPrizes(raffle: Raffle): ApiPrizeEntry[] {
    return [...(raffle.prize ?? [])].sort((a, b) => a.order - b.order);
  }

  winningTypeName(uuid: string): string {
    return this.winningTypes.find(w => w.uuid === uuid)?.winningtype ?? '—';
  }

  whatsappUrl(raffle: Raffle): string {
    const text = encodeURIComponent(`Hola! Quiero comprar cartones para el sorteo "${raffle.name}"`);
    return `https://wa.me/${this.cashierPhone}?text=${text}`;
  }
}
