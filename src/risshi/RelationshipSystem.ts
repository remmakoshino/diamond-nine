import { PlayerData, Talent } from '../characters/PlayerData';
import { TEAMMATES, ROMANCE_NPCS } from '../characters/NPCData';
import { TalentSystem, BLUE_TALENTS } from './TalentSystem';

/**
 * 人間関係システム — A9: 好感度イベント, A10: 恋愛イベント
 */
export class RelationshipSystem {
  static getAffinity(player: PlayerData, npcId: string): number {
    const rel = player.relationships.find(r => r.npcId === npcId);
    return rel ? rel.affinity : 0;
  }

  static changeAffinity(player: PlayerData, npcId: string, amount: number): void {
    let rel = player.relationships.find(r => r.npcId === npcId);
    if (!rel) {
      rel = { npcId, affinity: 0, events: [] };
      player.relationships.push(rel);
    }
    rel.affinity = Math.max(0, Math.min(100, rel.affinity + amount));
  }

  static addEvent(player: PlayerData, npcId: string, eventId: string): void {
    let rel = player.relationships.find(r => r.npcId === npcId);
    if (!rel) {
      rel = { npcId, affinity: 0, events: [] };
      player.relationships.push(rel);
    }
    if (!rel.events.includes(eventId)) {
      rel.events.push(eventId);
    }
  }

  static hasHadEvent(player: PlayerData, npcId: string, eventId: string): boolean {
    const rel = player.relationships.find(r => r.npcId === npcId);
    return rel ? rel.events.includes(eventId) : false;
  }

  /**
   * A9: 好感度による才能習得チェック
   */
  static checkAffinityTalentUnlock(player: PlayerData): Talent | null {
    for (const npc of TEAMMATES) {
      const affinity = this.getAffinity(player, npc.id);
      if (affinity >= 80 && !this.hasHadEvent(player, npc.id, 'talent_unlock')) {
        this.addEvent(player, npc.id, 'talent_unlock');
        // チームメイト固有の才能付与
        const talentMap: Record<string, string> = {
          asahina: 'steal_master',     // 朝比奈 → 盗塁名人
          takamiya: 'sharp_break',     // 鷹宮 → キレ
          muto: 'chance_maker',        // 武藤 → チャンスメーカー
          seto: 'rising_fastball',     // 瀬戸 → 伸びのある直球
        };
        const talentId = talentMap[npc.id];
        if (talentId) {
          const talent = BLUE_TALENTS.find(t => t.id === talentId);
          if (talent && !TalentSystem.hasTalent(player.talents, talentId)) {
            return talent;
          }
        }
      }
    }
    return null;
  }

  /**
   * A10: 恋愛対象の好感度チェック
   */
  static checkRomanceTalentUnlock(player: PlayerData): Talent | null {
    for (const npc of ROMANCE_NPCS) {
      const affinity = this.getAffinity(player, npc.id);
      if (affinity >= 80 && !this.hasHadEvent(player, npc.id, 'romance_talent')) {
        this.addEvent(player, npc.id, 'romance_talent');
        const talentMap: Record<string, string> = {
          sakuraba: 'recovery',
          kurose: 'foul_hit',
        };
        const talentId = talentMap[npc.id];
        if (talentId) {
          const talent = BLUE_TALENTS.find(t => t.id === talentId);
          if (talent && !TalentSystem.hasTalent(player.talents, talentId)) {
            return talent;
          }
        }
      }
    }
    return null;
  }

  /**
   * A10: デートコマンド処理
   */
  static processDate(player: PlayerData): { npcId: string; npcName: string; affinityGain: number } | null {
    // 最も好感度の高い恋愛対象とデート
    let bestNpc: typeof ROMANCE_NPCS[0] | null = null;
    let bestAffinity = -1;
    for (const npc of ROMANCE_NPCS) {
      const affinity = this.getAffinity(player, npc.id);
      if (affinity > bestAffinity) {
        bestAffinity = affinity;
        bestNpc = npc;
      }
    }
    if (!bestNpc) return null;
    const gain = 8 + Math.floor(Math.random() * 7);
    this.changeAffinity(player, bestNpc.id, gain);
    return { npcId: bestNpc.id, npcName: bestNpc.name, affinityGain: gain };
  }

  /**
   * 全NPCのサマリー取得
   */
  static getAllRelationshipSummary(player: PlayerData): Array<{ id: string; name: string; affinity: number; type: string }> {
    const result: Array<{ id: string; name: string; affinity: number; type: string }> = [];
    for (const npc of TEAMMATES) {
      result.push({ id: npc.id, name: npc.name, affinity: this.getAffinity(player, npc.id), type: 'teammate' });
    }
    for (const npc of ROMANCE_NPCS) {
      result.push({ id: npc.id, name: npc.name, affinity: this.getAffinity(player, npc.id), type: 'romance' });
    }
    return result;
  }
}
