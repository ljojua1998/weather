# Angular Signals

## რა არის Signals?

**Signal** არის რეაქტიული პრიმიტივი — მნიშვნელობის wrapper, რომელმაც იცის ვინ კითხულობს მას და როცა მნიშვნელობა იცვლება, ავტომატურად ატყობინებს ყველა "მომხმარებელს" (consumers).

მარტივად: Signal არის "ჭკვიანი ცვლადი", რომელმაც ზუსტად იცის სად გამოიყენება და შეცვლისას მხოლოდ იმ ადგილებს განაახლებს.

```typescript
import { signal } from '@angular/core';

// ჩვეულებრივი ცვლადი — Angular-მა არ იცის როდის შეიცვალა
let count = 0;

// Signal — Angular-მა ზუსტად იცის როდის და სად შეიცვალა
const count = signal(0);
```

---

## რატომ შეიქმნა Signals?

### Zone.js-ის პრობლემები

Angular-ის ძველი Change Detection სისტემა **Zone.js**-ზე იყო დამყარებული (დეტალურად იხილე [change-detection.md](./change-detection.md)):

```
მომხმარებელმა დააჭირა ღილაკს
        ↓
Zone.js: "რაღაც მოხდა!"
        ↓
Angular: "არ ვიცი რა შეიცვალა, ამიტომ ყველაფერს შევამოწმებ"
        ↓
მთელი კომპონენტების ხე მოწმდება ზემოდან ქვემოთ
```

**პრობლემა:** Zone.js-მა იცის **რომ** რაღაც მოხდა, მაგრამ **არ იცის რა** შეიცვალა.

### Signals-ის მიდგომა

```
count signal-ის მნიშვნელობა შეიცვალა
        ↓
Signal-მა იცის ზუსტად ვინ იყენებს მას
        ↓
მხოლოდ ის კომპონენტები განახლდება, სადაც count გამოიყენება
```

**გამოსავალი:** Signal-მა ზუსტად იცის **რა** შეიცვალა და **სად** უნდა აისახოს.

---

## Signal-ის ტიპები

Angular-ში სამი ძირითადი reactive primitive არსებობს:

### 1. `signal()` — Writable Signal (ჩაწერადი სიგნალი)

```typescript
import { signal } from '@angular/core';

// შექმნა
const name = signal('გიორგი');        // WritableSignal<string>
const age = signal(25);                // WritableSignal<number>
const users = signal<User[]>([]);      // WritableSignal<User[]>

// წაკითხვა — გამოძახება ფუნქციის სახით
console.log(name());   // 'გიორგი'
console.log(age());    // 25

// ჩაწერა — სამი მეთოდი:

// 1. set() — ახალი მნიშვნელობის დაყენება
name.set('ნიკა');

// 2. update() — წინა მნიშვნელობაზე დაფუძნებული ცვლილება
age.update(currentAge => currentAge + 1);

// 3. mutate() — ობიექტის/მასივის ადგილზე შეცვლა (არ არსებობს Angular 17+-ში, ამის ნაცვლად update გამოიყენე)
users.update(currentUsers => [...currentUsers, newUser]);
```

### 2. `computed()` — Computed Signal (გამოთვლილი სიგნალი)

Computed signal ავტომატურად ითვლის მნიშვნელობას სხვა signal-ებიდან. ის **read-only** არის — მხოლოდ კითხვა შეიძლება.

```typescript
import { signal, computed } from '@angular/core';

const firstName = signal('გიორგი');
const lastName = signal('ბერიძე');

// computed ავტომატურად ითვლის მნიშვნელობას
const fullName = computed(() => `${firstName()} ${lastName()}`);

console.log(fullName()); // 'გიორგი ბერიძე'

firstName.set('ნიკა');
console.log(fullName()); // 'ნიკა ბერიძე' ← ავტომატურად განახლდა!
```

**მნიშვნელოვანი თვისებები:**

- **Lazy** — გამოითვლება მხოლოდ მაშინ, როცა ვინმე წაიკითხავს
- **Cached** — თუ dependency-ები არ შეცვლილა, ხელახლა არ ითვლის
- **Read-only** — მხოლოდ კითხვა შეიძლება, `set()` ან `update()` არ აქვს

```typescript
const price = signal(100);
const quantity = signal(3);
const discount = signal(0.1);

const total = computed(() => {
  const subtotal = price() * quantity();
  return subtotal - (subtotal * discount());
});

console.log(total()); // 270

quantity.set(5);
console.log(total()); // 450 ← ავტომატურად გადაითვალა
```

### 3. `effect()` — Effect (გვერდითი ეფექტი)

Effect ავტომატურად ეშვება, როცა მის შიგნით გამოყენებული signal-ები იცვლება. გამოიყენება **გვერდითი ეფექტებისთვის** (logging, API calls, localStorage).

```typescript
import { signal, effect } from '@angular/core';

const theme = signal('dark');

// ეფექტი ავტომატურად ეშვება theme-ის ცვლილებისას
effect(() => {
  document.body.className = theme();
  console.log(`თემა შეიცვალა: ${theme()}`);
});

// effect მაშინვე ეშვება შექმნისას: "თემა შეიცვალა: dark"
theme.set('light');
// effect ისევ ეშვება: "თემა შეიცვალა: light"
```

**effect() წესები:**

```typescript
// ✅ კარგი გამოყენებები:
effect(() => {
  localStorage.setItem('theme', theme()); // localStorage-ში შენახვა
});

effect(() => {
  console.log('User:', currentUser()); // ლოგირება
});

effect(() => {
  this.analytics.track('page', currentPage()); // ანალიტიკა
});

// ❌ ცუდი გამოყენებები:
effect(() => {
  otherSignal.set(someSignal() * 2); // signal-ის შეცვლა effect-ში
  // ამის ნაცვლად გამოიყენე computed()!
});
```

**effect()-ში signal-ის შეცვლა არ არის რეკომენდებული** — ეს შეიძლება ციკლურ განახლებებს გამოიწვიოს. თუ მაინც გჭირდება, გამოიყენე `allowSignalWrites`:

```typescript
effect(() => {
  derivedValue.set(sourceSignal() * 2);
}, { allowSignalWrites: true });

// მაგრამ უმჯობესია:
const derivedValue = computed(() => sourceSignal() * 2);
```

---

## Signals კომპონენტებში

### ძირითადი გამოყენება

```typescript
import { Component, signal, computed } from '@angular/core';

@Component({
  selector: 'app-counter',
  template: `
    <h1>მთვლელი: {{ count() }}</h1>
    <p>ორმაგი: {{ doubled() }}</p>
    <button (click)="increment()">+</button>
    <button (click)="decrement()">-</button>
    <button (click)="reset()">გასუფთავება</button>
  `
})
export class CounterComponent {
  count = signal(0);
  doubled = computed(() => this.count() * 2);

  increment() {
    this.count.update(n => n + 1);
  }

  decrement() {
    this.count.update(n => n - 1);
  }

  reset() {
    this.count.set(0);
  }
}
```

**შენიშვნე:** template-ში signal-ს ფუნქციის სახით ვიძახებთ — `count()`, არა `count`.

### Signal-based Input/Output

Angular 17.1+ -ში შეგიძლია Input-ები და Output-ები signal-ებად გამოაცხადო:

#### input()

```typescript
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-user-card',
  template: `
    <div class="card">
      <h2>{{ name() }}</h2>
      <p>ასაკი: {{ age() }}</p>
      <p *ngIf="email()">ემაილი: {{ email() }}</p>
    </div>
  `
})
export class UserCardComponent {
  // სავალდებულო input
  name = input.required<string>();    // InputSignal<string>

  // არასავალდებულო input default მნიშვნელობით
  age = input(0);                      // InputSignal<number>

  // არასავალდებულო input undefined-ით
  email = input<string>();             // InputSignal<string | undefined>
}
```

```html
<!-- გამოყენება მშობელ კომპონენტში -->
<app-user-card
  [name]="'გიორგი'"
  [age]="25"
  [email]="'giorgi@example.com'"
/>
```

**input() vs @Input():**

| თვისება | @Input() | input() |
|---------|----------|---------|
| ტიპი | ჩვეულებრივი property | Signal (read-only) |
| Required | @Input({ required: true }) | input.required() |
| Transform | @Input({ transform: ... }) | input(..., { transform: ... }) |
| Reactive | არა | დიახ — computed/effect-ში გამოიყენება |

```typescript
// input() transform-ით
const disabled = input(false, {
  transform: (value: string | boolean) => typeof value === 'string' ? value !== 'false' : value
});
```

#### output()

```typescript
import { Component, output } from '@angular/core';

@Component({
  selector: 'app-search',
  template: `
    <input
      [value]="query()"
      (input)="onInput($event)"
      (keyup.enter)="search.emit(query())"
    />
    <button (click)="search.emit(query())">ძიება</button>
  `
})
export class SearchComponent {
  query = signal('');
  search = output<string>();  // OutputEmitterRef<string>

  onInput(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
```

```html
<app-search (search)="onSearch($event)" />
```

#### model() — Two-way Binding

```typescript
import { Component, model } from '@angular/core';

@Component({
  selector: 'app-toggle',
  template: `
    <button (click)="checked.set(!checked())">
      {{ checked() ? 'ჩართული' : 'გამორთული' }}
    </button>
  `
})
export class ToggleComponent {
  // model = signal + input + output ერთად
  checked = model(false);  // ModelSignal<boolean>
}
```

```html
<!-- მშობელ კომპონენტში — two-way binding -->
<app-toggle [(checked)]="isEnabled" />
```

`model()` აერთიანებს:
- **input** — მშობლიდან მნიშვნელობის მიღება
- **signal** — შიდა მნიშვნელობის შენახვა
- **output** — მშობელში ცვლილების გაგზავნა

---

## Signal-ები სერვისებში

```typescript
import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CartService {
  // Private signals — მხოლოდ სერვისის შიგნით იცვლება
  private items = signal<CartItem[]>([]);

  // Public read-only signals — კომპონენტებიდან კითხვა შეიძლება
  readonly cartItems = this.items.asReadonly();
  readonly itemCount = computed(() => this.items().length);
  readonly total = computed(() =>
    this.items().reduce((sum, item) => sum + item.price * item.quantity, 0)
  );

  addItem(item: CartItem) {
    this.items.update(current => [...current, item]);
  }

  removeItem(id: number) {
    this.items.update(current => current.filter(item => item.id !== id));
  }

  updateQuantity(id: number, quantity: number) {
    this.items.update(current =>
      current.map(item =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  }

  clearCart() {
    this.items.set([]);
  }
}
```

```typescript
// კომპონენტში გამოყენება
@Component({
  template: `
    <div *ngFor="let item of cartService.cartItems()">
      {{ item.name }} — {{ item.price }}₾ x {{ item.quantity }}
    </div>
    <p>სულ: {{ cartService.total() }}₾</p>
    <p>რაოდენობა: {{ cartService.itemCount() }}</p>
  `
})
export class CartComponent {
  cartService = inject(CartService);
}
```

### asReadonly() — Signal-ის დაცვა

```typescript
const count = signal(0);
const readonlyCount = count.asReadonly(); // Signal<number> — არა WritableSignal

readonlyCount();       // ✅ წაკითხვა შეიძლება
readonlyCount.set(5);  // ❌ კომპილაციის შეცდომა — set არ არსებობს
```

---

## RxJS-თან ინტეგრაცია

Angular-ში Signals და RxJS ერთად მუშაობს. ორი utility ფუნქცია არსებობს:

### toSignal() — Observable-დან Signal-ად

```typescript
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  template: `<p>წამები: {{ seconds() }}</p>`
})
export class TimerComponent {
  // Observable → Signal
  seconds = toSignal(interval(1000), { initialValue: 0 });
}
```

```typescript
// HTTP მოთხოვნა signal-ად
@Component({
  template: `
    <div *ngFor="let user of users()">{{ user.name }}</div>
  `
})
export class UsersComponent {
  private http = inject(HttpClient);
  users = toSignal(this.http.get<User[]>('/api/users'), {
    initialValue: []
  });
}
```

**toSignal() პარამეტრები:**

```typescript
// initialValue — საწყისი მნიშვნელობა სანამ Observable-ს პირველი emit მოუვა
toSignal(obs$, { initialValue: [] });

// requireSync — Observable-ს დაუყოვნებლივ უნდა emit ჰქონდეს (BehaviorSubject)
toSignal(behaviorSubject$, { requireSync: true });

// manualCleanup — ავტომატურად არ გააუქმებს subscription-ს
toSignal(obs$, { manualCleanup: true });
```

### toObservable() — Signal-დან Observable-ად

```typescript
import { toObservable } from '@angular/core/rxjs-interop';

@Component({...})
export class SearchComponent {
  query = signal('');

  // Signal → Observable, შემდეგ RxJS ოპერატორების გამოყენება
  results$ = toObservable(this.query).pipe(
    debounceTime(300),
    distinctUntilChanged(),
    switchMap(query => this.http.get<Result[]>(`/api/search?q=${query}`))
  );

  // და ისევ signal-ად გარდაქმნა
  results = toSignal(this.results$, { initialValue: [] });
}
```

---

## linkedSignal() — დამოკიდებული Signal

`linkedSignal()` (Angular 19+) ქმნის writable signal-ს, რომელიც ავტომატურად reset-დება სხვა signal-ის ცვლილებისას:

```typescript
import { signal, linkedSignal } from '@angular/core';

const items = signal(['ვაშლი', 'მსხალი', 'ბანანი']);

// selectedItem ავტომატურად reset-დება items-ის ცვლილებისას
const selectedItem = linkedSignal(() => items()[0]);

console.log(selectedItem()); // 'ვაშლი'

selectedItem.set('მსხალი');  // ხელით შეცვლა
console.log(selectedItem()); // 'მსხალი'

items.set(['კივი', 'მანგო']); // items შეიცვალა
console.log(selectedItem());  // 'კივი' ← ავტომატურად reset-და პირველ ელემენტზე
```

### პრაქტიკული მაგალითი — Pagination:

```typescript
@Component({
  template: `
    <select (change)="category.set($event.target.value)">
      <option value="phones">ტელეფონები</option>
      <option value="laptops">ლეპტოპები</option>
    </select>
    <p>გვერდი: {{ currentPage() }}</p>
    <button (click)="currentPage.set(currentPage() + 1)">შემდეგი</button>
  `
})
export class ProductsComponent {
  category = signal('phones');

  // კატეგორიის ცვლილებისას გვერდი ავტომატურად 1-ზე ბრუნდება
  currentPage = linkedSignal({
    source: this.category,
    computation: () => 1
  });
}
```

---

## resource() — ასინქრონული მონაცემების ჩატვირთვა

`resource()` (Angular 19+) არის signal-based მექანიზმი ასინქრონული მონაცემების ჩატვირთვისთვის:

```typescript
import { resource, signal } from '@angular/core';

@Component({
  template: `
    @if (userResource.isLoading()) {
      <p>იტვირთება...</p>
    }
    @if (userResource.value(); as user) {
      <h1>{{ user.name }}</h1>
    }
    @if (userResource.error(); as error) {
      <p>შეცდომა: {{ error }}</p>
    }
  `
})
export class UserComponent {
  userId = signal(1);

  userResource = resource({
    request: () => ({ id: this.userId() }),  // dependency signal
    loader: async ({ request }) => {
      const response = await fetch(`/api/users/${request.id}`);
      return response.json() as Promise<User>;
    }
  });
}
```

**resource() ავტომატურად:**
- userId-ის ცვლილებისას ხელახლა იტვირთება
- აწვდის loading/error/value სტატუსებს
- წინა მოთხოვნას აუქმებს (AbortSignal)

### rxResource() — RxJS ვერსია

```typescript
import { rxResource } from '@angular/core/rxjs-interop';

userResource = rxResource({
  request: () => ({ id: this.userId() }),
  loader: ({ request }) => this.http.get<User>(`/api/users/${request.id}`)
});
```

---

## Zoneless Angular — Signals-ის გარეშე Zone.js

Signal-ების ერთ-ერთი მთავარი მიზანია Angular-ში Zone.js-ის საჭიროების მოშორება:

### როგორ ჩავრთოთ Zoneless Mode

```typescript
// app.config.ts
import { provideExperimentalZonelessChangeDetection } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideExperimentalZonelessChangeDetection()
  ]
};
```

### Zoneless-ის უპირატესობები

1. **პატარა Bundle ზომა** — Zone.js (~15-20KB) აღარ ჩაიტვირთება
2. **უკეთესი Performance** — მხოლოდ ის კომპონენტები განახლდება, სადაც signal-ები შეიცვალა
3. **უკეთესი Debugging** — სუფთა stack trace-ები Zone.js-ის monkey-patching-ის გარეშე
4. **SSR Performance** — სერვერზე Zone.js-ის overhead აღარ არის

### Zoneless კომპონენტი

```typescript
@Component({
  selector: 'app-todo',
  template: `
    <input #input />
    <button (click)="addTodo(input.value); input.value = ''">დამატება</button>
    <ul>
      @for (todo of todos(); track todo.id) {
        <li>
          {{ todo.text }}
          <button (click)="removeTodo(todo.id)">წაშლა</button>
        </li>
      }
    </ul>
    <p>სულ: {{ todos().length }}</p>
  `
})
export class TodoComponent {
  private nextId = 0;
  todos = signal<Todo[]>([]);

  addTodo(text: string) {
    this.todos.update(todos => [...todos, { id: this.nextId++, text }]);
  }

  removeTodo(id: number) {
    this.todos.update(todos => todos.filter(t => t.id !== id));
  }
}
```

Zone.js-ის გარეშე, Angular-ს **signal-ების** მეშვეობით ზუსტად ეცოდინება რომელი კომპონენტი უნდა განახლდეს.

---

## Signal-ები vs RxJS Observable-ები

| თვისება | Signal | Observable |
|---------|--------|------------|
| მნიშვნელობის წვდომა | სინქრონული — `value()` | ასინქრონული — `subscribe()` |
| საწყისი მნიშვნელობა | ყოველთვის აქვს | შეიძლება არ ჰქონდეს |
| Glitch-free | დიახ | არა (ყოველთვის) |
| სირთულე | მარტივი | რთული |
| ოპერატორები | computed, effect | map, filter, switchMap + 100 სხვა |
| Template-ში | პირდაპირ — `value()` | async pipe — `value$ \| async` |
| გამოყენება | UI state, კომპონენტის მდგომარეობა | HTTP, WebSocket, streams |

### როდის რომელი გამოვიყენოთ?

**Signals:**
- კომპონენტის ლოკალური state
- სერვისის state management
- კომპონენტებს შორის მონაცემთა გაცვლა
- UI-სთან დაკავშირებული მდგომარეობა

**RxJS:**
- HTTP მოთხოვნები
- WebSocket კავშირები
- რთული ასინქრონული ლოგიკა (debounce, retry, race)
- Event streams

---

## Glitch-free Execution

Signal-ების ერთ-ერთი მთავარი უპირატესობაა **glitch-free** ხასიათი:

```typescript
const firstName = signal('გიორგი');
const lastName = signal('ბერიძე');
const fullName = computed(() => `${firstName()} ${lastName()}`);

// RxJS-ში (combineLatest) — შეიძლება შუალედური მნიშვნელობა აისახოს:
// "ნიკა ბერიძე" → "ნიკა ჯანელიძე" (ორი ცალკეული emit)

// Signal-ში — computed ითვლის მხოლოდ საბოლოო შედეგს:
firstName.set('ნიკა');
lastName.set('ჯანელიძე');
// fullName() → "ნიკა ჯანელიძე" (პირდაპირ საბოლოო)
```

Signals ითვლის მნიშვნელობებს **lazy**-ად — მხოლოდ მაშინ, როცა ვინმე წაიკითხავს, ამიტომ შუალედური არასწორი მნიშვნელობები არ ჩნდება.

---

## პატარა, სრული მაგალითი — Todo აპლიკაცია

```typescript
// todo.service.ts
@Injectable({ providedIn: 'root' })
export class TodoService {
  private todos = signal<Todo[]>([]);
  private filter = signal<'all' | 'active' | 'completed'>('all');

  readonly filteredTodos = computed(() => {
    const todos = this.todos();
    const filter = this.filter();

    switch (filter) {
      case 'active': return todos.filter(t => !t.done);
      case 'completed': return todos.filter(t => t.done);
      default: return todos;
    }
  });

  readonly activeCount = computed(() =>
    this.todos().filter(t => !t.done).length
  );

  readonly completedCount = computed(() =>
    this.todos().filter(t => t.done).length
  );

  setFilter(filter: 'all' | 'active' | 'completed') {
    this.filter.set(filter);
  }

  addTodo(text: string) {
    this.todos.update(todos => [
      ...todos,
      { id: Date.now(), text, done: false }
    ]);
  }

  toggleTodo(id: number) {
    this.todos.update(todos =>
      todos.map(t => t.id === id ? { ...t, done: !t.done } : t)
    );
  }

  removeTodo(id: number) {
    this.todos.update(todos => todos.filter(t => t.id !== id));
  }
}

// todo.component.ts
@Component({
  selector: 'app-todo',
  template: `
    <h1>ჩემი საქმეები</h1>

    <input #input (keyup.enter)="add(input.value); input.value = ''" />

    <div>
      <button (click)="todoService.setFilter('all')">ყველა</button>
      <button (click)="todoService.setFilter('active')">აქტიური ({{ todoService.activeCount() }})</button>
      <button (click)="todoService.setFilter('completed')">დასრულებული ({{ todoService.completedCount() }})</button>
    </div>

    @for (todo of todoService.filteredTodos(); track todo.id) {
      <div [class.done]="todo.done">
        <input type="checkbox" [checked]="todo.done" (change)="todoService.toggleTodo(todo.id)" />
        {{ todo.text }}
        <button (click)="todoService.removeTodo(todo.id)">✕</button>
      </div>
    }
  `
})
export class TodoComponent {
  todoService = inject(TodoService);

  add(text: string) {
    if (text.trim()) {
      this.todoService.addTodo(text);
    }
  }
}
```

---

## შეჯამება

| კონცეფცია | აღწერა | გამოყენება |
|-----------|--------|-----------|
| `signal()` | Writable reactive value | State-ის შენახვა |
| `computed()` | Derived read-only value | გამოთვლილი მნიშვნელობები |
| `effect()` | Side effect runner | Logging, localStorage, API |
| `input()` | Signal-based Input | კომპონენტის input-ები |
| `output()` | Event emitter | კომპონენტის output-ები |
| `model()` | Two-way binding signal | [(ngModel)]-ის ანალოგი |
| `linkedSignal()` | Auto-resetting signal | Pagination, filters |
| `resource()` | Async data loader | HTTP მონაცემების ჩატვირთვა |
| `toSignal()` | Observable → Signal | RxJS ინტეგრაცია |
| `toObservable()` | Signal → Observable | RxJS ინტეგრაცია |

**Signals არის Angular-ის მომავალი.** ეტაპობრივად ის ჩაანაცვლებს Zone.js-ზე დამყარებულ Change Detection-ს და Angular-ის აპლიკაციებს უფრო სწრაფს, მარტივს და ეფექტურს გახდის.