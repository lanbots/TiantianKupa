namespace kupa {

    /** 池化粒子节点（复用 fx_sparkle_png） */
    class ParticleItem extends egret.Bitmap implements IPoolable {
        public vx: number = 0;
        public vy: number = 0;
        public life: number = 0;
        public maxLife: number = 0.4;
        public gravity: number = 0;

        public reset(): void {
            this.vx = 0;
            this.vy = 0;
            this.life = 0;
            this.maxLife = 0.4;
            this.gravity = 0;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
        }
    }

    /** 池化飘字节点 */
    class FloatingTextItem extends egret.TextField implements IPoolable {
        public vy: number = -60;
        public life: number = 0;
        public maxLife: number = 0.7;

        public reset(): void {
            this.vy = -60;
            this.life = 0;
            this.maxLife = 0.7;
            this.alpha = 1;
            this.scaleX = 1;
            this.scaleY = 1;
            this.text = "";
        }
    }

    /**
     * 粒子与飘字特效管理器（Entity/FX 层）
     * 通过双 ObjectPool 管理高频短生命周期特效，防止吃金币与冲刺拖尾产生大量 GC。
     */
    export class ParticleSystem {
        private layer: egret.DisplayObjectContainer;
        private particlePool: ObjectPool<ParticleItem>;
        private textPool: ObjectPool<FloatingTextItem>;

        public constructor(layer: egret.DisplayObjectContainer) {
            this.layer = layer;
            this.particlePool = new ObjectPool<ParticleItem>(() => {
                const item = new ParticleItem(RES.getRes("fx_sparkle_png"));
                item.anchorOffsetX = 24;
                item.anchorOffsetY = 24;
                return item;
            }, 40);
            this.textPool = new ObjectPool<FloatingTextItem>(() => new FloatingTextItem(), 10);
        }

        /** 发射环形爆裂粒子（吃金币/道具/撞飞障碍） */
        public emitBurst(x: number, y: number, color: number, count: number = 10, speed: number = 220): void {
            for (let i = 0; i < count; i++) {
                const p = this.particlePool.acquire();
                const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
                const spd = speed * (0.5 + Math.random() * 0.7);
                p.x = x;
                p.y = y;
                p.vx = Math.cos(angle) * spd;
                p.vy = Math.sin(angle) * spd;
                p.maxLife = 0.28 + Math.random() * 0.2;
                p.gravity = 420;
                const s = 0.28 + Math.random() * 0.26;
                p.scaleX = s;
                p.scaleY = s;
                this.setTint(p, color);
                this.layer.addChild(p);
            }
        }

        /** 发射落地扬尘粒子 */
        public emitDust(x: number, y: number): void {
            for (let i = 0; i < 4; i++) {
                const p = this.particlePool.acquire();
                p.x = x + (Math.random() - 0.5) * 16;
                p.y = y - Math.random() * 6;
                p.vx = -120 - Math.random() * 100;
                p.vy = -30 - Math.random() * 60;
                p.maxLife = 0.25 + Math.random() * 0.12;
                p.gravity = 80;
                const s = 0.26 + Math.random() * 0.18;
                p.scaleX = s;
                p.scaleY = s;
                this.setTint(p, 0xE2E8F0);
                this.layer.addChild(p);
            }
        }

        /** 发射极速冲刺/Fever 拖尾光斑 */
        public emitDashTrail(x: number, y: number, color: number): void {
            const p = this.particlePool.acquire();
            p.x = x - 18;
            p.y = y - 20 - Math.random() * 45;
            p.vx = -260 - Math.random() * 120;
            p.vy = (Math.random() - 0.5) * 40;
            p.maxLife = 0.22;
            p.gravity = 0;
            p.scaleX = 0.85;
            p.scaleY = 0.24;
            this.setTint(p, color);
            this.layer.addChild(p);
        }

        private setTint(bmp: egret.Bitmap, color: number): void {
            if ((bmp as any).tint !== undefined) {
                (bmp as any).tint = color;
            }
        }

        /** 发射向上飘动的得分/提示文字 */
        public emitFloatingText(x: number, y: number, msg: string, color: number = 0xFDE047): void {
            const t = this.textPool.acquire();
            t.x = x - 70;
            t.y = y - 20;
            t.width = 140;
            t.textAlign = egret.HorizontalAlign.CENTER;
            t.size = 26;
            t.bold = true;
            t.textColor = color;
            t.stroke = 3;
            t.strokeColor = 0x0F172A;
            t.text = msg;
            t.vy = -75;
            t.maxLife = 0.72;
            this.layer.addChild(t);
        }

        /** 更新所有活跃粒子与飘字的生命周期 */
        public update(dt: number): void {
            const particles = this.particlePool.getActive();
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    if (p.parent) p.parent.removeChild(p);
                    this.particlePool.release(p);
                    continue;
                }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += p.gravity * dt;
                p.alpha = 1 - p.life / p.maxLife;
            }

            const texts = this.textPool.getActive();
            for (let i = texts.length - 1; i >= 0; i--) {
                const t = texts[i];
                t.life += dt;
                if (t.life >= t.maxLife) {
                    if (t.parent) t.parent.removeChild(t);
                    this.textPool.release(t);
                    continue;
                }
                t.y += t.vy * dt;
                const progress = t.life / t.maxLife;
                t.alpha = progress > 0.5 ? 1 - (progress - 0.5) * 2 : 1;
            }
        }

        /** 清空并回收所有粒子与飘字 */
        public clear(): void {
            this.particlePool.releaseAll((p) => {
                if (p.parent) p.parent.removeChild(p);
            });
            this.textPool.releaseAll((t) => {
                if (t.parent) t.parent.removeChild(t);
            });
        }
    }
}
