import { Component, signal } from '@angular/core';
import { Layout } from './components/layout/layout';
import { RouterOutlet } from '@angular/router';
import { concatMap, delay, exhaustMap, from, mergeMap, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('weather');

  constructor() {
    const maps = (operator: any) => () => {
      from([1, 2, 3, 4, 5])
        .pipe(operator((x: any) => of(x).pipe(delay(500))))
        .subscribe(
          console.log,
          () => {},
          () => console.log(`${operator.name} done`),
        );
    };
    maps(exhaustMap)();
  }
}
