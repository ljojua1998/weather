# Angular Change Detection

## რა არის Change Detection?

Change Detection (ცვლილებების აღმოჩენა) არის Angular-ის ძირითადი მექანიზმი, რომელიც პასუხისმგებელია აპლიკაციის მონაცემებსა და DOM-ს (ბრაუზერში გამოსახულ HTML-ს) შორის სინქრონიზაციაზე.

მარტივად რომ ვთქვათ: როცა შენი კომპონენტის მონაცემი იცვლება, Angular-მა უნდა გაიგოს რომ ეს ცვლილება მოხდა და შესაბამისად განაახლოს ეკრანზე გამოსახული ინფორმაცია. სწორედ ამ პროცესს ჰქვია Change Detection.

### მაგალითი:

```typescript
@Component({
  template: `<h1>{{ username }}</h1>`
})
export class UserComponent {
  username = 'გიორგი';

  changeName() {
    this.username = 'ნიკა'; // მონაცემი შეიცვალა
    // Angular-მა უნდა გაიგოს ეს და DOM-ში განაახლოს <h1> ელემენტი
  }
}
```

---

## როგორ მუშაობს Change Detection?

### Zone.js — Angular-ის "მოსმენის" მექანიზმი

Angular იყენებს ბიბლიოთეკას სახელად **Zone.js**, რომელიც "ეხვევა" ბრაუზერის ყველა ასინქრონულ ოპერაციას და Angular-ს ატყობინებს, რომ რაღაც მოხდა.

Zone.js აკონტროლებს:

- **Events** — click, input, mouseover და ა.შ.
- **setTimeout / setInterval** — ტაიმერები
- **HTTP მოთხოვნები** — XMLHttpRequest, fetch
- **Promises** — ასინქრონული ოპერაციები

როდესაც რომელიმე ამ ოპერაციიდან დასრულდება, Zone.js ეუბნება Angular-ს: "რაღაც მოხდა, შეამოწმე ცვლილებები!"

### Change Detection ციკლი

როცა Angular-ს ეტყობინება ცვლილების შესახებ, ის ასრულებს შემდეგ პროცესს:

```
1. Zone.js ატყობინებს Angular-ს → "მოვლენა მოხდა"
2. Angular იწყებს Change Detection ციკლს
3. იწყება Root კომპონენტიდან (AppComponent)
4. ჩადის ყოველ შვილ კომპონენტში (ზემოდან ქვემოთ)
5. ყოველ კომპონენტში ადარებს ძველ მნიშვნელობებს ახალთან
6. თუ ცვლილება აღმოაჩინა — განაახლებს DOM-ს
7. ციკლი მთავრდება
```

ვიზუალურად:

```
        AppComponent          ← შემოწმება იწყება აქედან
       /           \
  HeaderComponent  MainComponent     ← შემდეგ შვილებში
     |            /        \
  NavComponent  ListComponent  DetailComponent  ← და ასე ყველგან
```

**ყველა კომპონენტი მოწმდება ყოველ ციკლში** — ეს არის Default სტრატეგია.

---

## Change Detection სტრატეგიები

Angular-ში ორი Change Detection სტრატეგია არსებობს:

### 1. Default (ChangeDetectionStrategy.Default)

```typescript
@Component({
  selector: 'app-user',
  template: `<p>{{ user.name }}</p>`,
  // changeDetection: ChangeDetectionStrategy.Default  ← ეს არის default
})
export class UserComponent {
  user = { name: 'გიორგი' };
}
```

**როგორ მუშაობს:**
- ყოველი ასინქრონული მოვლენის შემდეგ Angular ამოწმებს **ყველა** კომპონენტს
- ძველი მნიშვნელობები უდარდება ახალს (dirty checking)
- არ აქვს მნიშვნელობა ცვლილება ამ კომპონენტს ეხება თუ არა

**პლიუსები:**
- მარტივი გამოსაყენებელი — არაფერზე ფიქრი არ გჭირდება
- ყველა ცვლილება ავტომატურად აისახება
- დამწყებთათვის იდეალური

**მინუსები:**
- არაეფექტური დიდ აპლიკაციებში
- ზედმეტი შემოწმებები ხდება
- შეიძლება performance-ის პრობლემები გამოიწვიოს

---

### 2. OnPush (ChangeDetectionStrategy.OnPush)

```typescript
@Component({
  selector: 'app-user',
  template: `<p>{{ user.name }}</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush  // ← OnPush სტრატეგია
})
export class UserComponent {
  @Input() user!: { name: string };
}
```

**როგორ მუშაობს:**
Angular ამოწმებს კომპონენტს **მხოლოდ** შემდეგ შემთხვევებში:

1. **@Input() რეფერენსი შეიცვალა** — არა მნიშვნელობა, არამედ ობიექტის რეფერენსი
2. **მოვლენა მოხდა კომპონენტის შიგნით** — click, keyup და ა.შ.
3. **async pipe გამოიყენება template-ში** — Observable-დან მონაცემის მიღებისას
4. **ხელით გამოიძახება** — `ChangeDetectorRef.markForCheck()` ან `detectChanges()`

#### @Input() რეფერენსის ცვლილება:

```typescript
// ✅ ეს იმუშავებს — ახალი ობიექტი (ახალი რეფერენსი)
this.user = { name: 'ნიკა' };

// ❌ ეს არ იმუშავებს — იგივე ობიექტი, მხოლოდ პროპერტი შეიცვალა
this.user.name = 'ნიკა';
```

#### რატომ არის ეს მნიშვნელოვანი?

JavaScript-ში ობიექტები რეფერენსით ინახება. OnPush ადარებს რეფერენსებს (`===`), არა შიდა მნიშვნელობებს:

```typescript
const obj1 = { name: 'გიორგი' };
const obj2 = obj1;
obj2.name = 'ნიკა';

console.log(obj1 === obj2); // true — რეფერენსი იგივეა!
// Angular ფიქრობს: "არაფერი შეცვლილა"

const obj3 = { ...obj1, name: 'ნიკა' }; // spread ოპერატორი
console.log(obj1 === obj3); // false — ახალი რეფერენსი!
// Angular ფიქრობს: "ცვლილებაა, განვაახლო DOM"
```

#### async pipe — OnPush-ის საუკეთესო მეგობარი:

```typescript
@Component({
  selector: 'app-users',
  template: `
    <div *ngFor="let user of users$ | async">
      {{ user.name }}
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UsersComponent {
  users$ = this.http.get<User[]>('/api/users');
}
```

`async` pipe ავტომატურად იძახებს `markForCheck()` — ამიტომ OnPush-თან შესანიშნავად მუშაობს.

#### ხელით Change Detection:

```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MyComponent {
  data = '';

  constructor(private cdr: ChangeDetectorRef) {}

  someMethod() {
    this.data = 'ახალი მნიშვნელობა';

    // ვარიანტი 1: მონიშნავს კომპონენტს შესამოწმებლად
    this.cdr.markForCheck();

    // ვარიანტი 2: დაუყოვნებლივ ამოწმებს ამ კომპონენტს და შვილებს
    this.cdr.detectChanges();
  }
}
```

**`markForCheck()` vs `detectChanges()`:**

| მეთოდი | რას აკეთებს |
|--------|-------------|
| `markForCheck()` | მონიშნავს კომპონენტს "dirty"-ად, მომდევნო ციკლში შემოწმდება |
| `detectChanges()` | დაუყოვნებლივ ამოწმებს ამ კომპონენტს და მის შვილებს |

**OnPush პლიუსები:**
- გაცილებით უკეთესი performance
- ნაკლები ზედმეტი შემოწმება
- იძულებს immutable მონაცემებთან მუშაობას (რაც კარგი პრაქტიკაა)
- production აპლიკაციებისთვის რეკომენდებული

**OnPush მინუსები:**
- უფრო რთული გამოსაყენებელი
- ადვილი შეცდომების დაშვება (მონაცემი შეიცვალა მაგრამ ეკრანზე არ აისახა)
- immutable მონაცემებთან მუშაობის ცოდნა სჭირდება

---

## Change Detection-ის შიდა მექანიზმი (Dirty Checking)

Angular ყოველ template expression-ს ამოწმებს ძველი მნიშვნელობის მიხედვით:

```html
<h1>{{ title }}</h1>              <!-- ადარებს ძველ title-ს ახალს -->
<p [class.active]="isActive"></p> <!-- ადარებს ძველ isActive-ს ახალს -->
<div *ngIf="showContent">...</div> <!-- ადარებს ძველ showContent-ს ახალს -->
```

ეს შედარება ხდება `===` ოპერატორით (strict equality):

- **Primitive ტიპები** (string, number, boolean) — მნიშვნელობით უდარდება
- **ობიექტები და მასივები** — რეფერენსით უდარდება

```typescript
// Primitive — მნიშვნელობით
'გიორგი' === 'გიორგი'  // true — არ განახლდება
'გიორგი' === 'ნიკა'    // false — განახლდება

// ობიექტი — რეფერენსით
{ name: 'გიორგი' } === { name: 'გიორგი' }  // false — ორი სხვადასხვა ობიექტი
const obj = { name: 'გიორგი' };
obj === obj  // true — იგივე რეფერენსი
```

---

## ExpressionChangedAfterItHasBeenCheckedError

ეს არის Angular-ის ერთ-ერთი ყველაზე ხშირი შეცდომა:

```
ExpressionChangedAfterItHasBeenCheckedError:
Expression has changed after it was checked.
Previous value: 'გიორგი'. Current value: 'ნიკა'.
```

### რატომ ხდება?

Development mode-ში Angular ორჯერ ამოწმებს ყველა expression-ს:
1. პირველი შემოწმება — ნორმალური Change Detection
2. მეორე შემოწმება — ვერიფიკაცია (მხოლოდ dev mode-ში)

თუ პირველ და მეორე შემოწმებას შორის მნიშვნელობა შეიცვალა — Angular ისვრის ამ შეცდომას.

### ტიპიური მიზეზები:

```typescript
// ❌ ცუდი — ყოველი შემოწმებისას ახალი მნიშვნელობა
@Component({
  template: `<p>{{ getTime() }}</p>`  // ყოველი გამოძახება სხვადასხვა შედეგს აბრუნებს
})
export class BadComponent {
  getTime() {
    return Date.now(); // ყოველთვის სხვადასხვა!
  }
}

// ❌ ცუდი — ngAfterViewInit-ში მონაცემის ცვლილება
@Component({
  template: `<p>{{ title }}</p>`
})
export class BadComponent2 {
  title = 'თავდაპირველი';

  ngAfterViewInit() {
    this.title = 'შეცვლილი'; // Change Detection-ის შემდეგ იცვლება
  }
}
```

### გამოსწორება:

```typescript
// ✅ კარგი — ngAfterViewInit-ში setTimeout-ის გამოყენება
ngAfterViewInit() {
  setTimeout(() => {
    this.title = 'შეცვლილი'; // ახალ ციკლში შეიცვლება
  });
}

// ✅ კარგი — ChangeDetectorRef.detectChanges()
ngAfterViewInit() {
  this.title = 'შეცვლილი';
  this.cdr.detectChanges(); // ხელით გავუშვათ ახალი შემოწმება
}
```

---

## NgZone — Zone.js-ის Angular wrapper

`NgZone` არის სერვისი, რომელიც საშუალებას გაძლევს კონტროლი გქონდეს Zone.js-ზე:

### runOutsideAngular — Change Detection-ის გარეშე

```typescript
@Component({
  template: `<canvas #canvas></canvas>`
})
export class AnimationComponent {
  constructor(private ngZone: NgZone) {}

  startAnimation() {
    // ანიმაცია Change Detection-ის გარეშე — უკეთესი performance
    this.ngZone.runOutsideAngular(() => {
      setInterval(() => {
        this.updateCanvas(); // ეს არ გამოიწვევს Change Detection-ს
      }, 16); // ~60fps
    });
  }
}
```

### run — Change Detection-ში დაბრუნება

```typescript
this.ngZone.runOutsideAngular(() => {
  someExternalLibrary.onEvent(() => {
    this.ngZone.run(() => {
      this.data = 'ახალი მონაცემი'; // ეს გამოიწვევს Change Detection-ს
    });
  });
});
```

---

## Performance-ის ოპტიმიზაცია

### 1. გამოიყენე OnPush ყველგან სადაც შესაძლებელია

```typescript
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush
})
```

### 2. გამოიყენე trackBy ngFor-ში

```typescript
// ❌ trackBy-ს გარეშე — ყველა ელემენტი თავიდან რენდერდება
<div *ngFor="let item of items">

// ✅ trackBy-ით — მხოლოდ შეცვლილი ელემენტები განახლდება
<div *ngFor="let item of items; trackBy: trackById">

trackById(index: number, item: Item): number {
  return item.id;
}
```

### 3. გამოიყენე pure pipes ფუნქციების ნაცვლად

```typescript
// ❌ ფუნქცია template-ში — ყოველ ციკლში გამოიძახება
<p>{{ formatName(user) }}</p>

// ✅ Pure Pipe — მხოლოდ input-ის ცვლილებისას გამოიძახება
<p>{{ user | formatName }}</p>

@Pipe({ name: 'formatName', pure: true })
export class FormatNamePipe implements PipeTransform {
  transform(user: User): string {
    return `${user.firstName} ${user.lastName}`;
  }
}
```

### 4. გამოიყენე runOutsideAngular ხშირი ოპერაციებისთვის

ანიმაციები, scroll ივენთები, mousemove — ეს ყველაფერი უმჯობესია Zone-ის გარეთ გაეშვას.

---

## Change Detection-ის მომავალი

Angular-ის გუნდი აქტიურად მუშაობს Change Detection-ის სისტემის ფუნდამენტურ გარდაქმნაზე:

### Zone.js-ის მოშორება (Zoneless Angular)

Angular-ის გეგმა არის **Zone.js-ის სრულად მოშორება** და მის ნაცვლად **Signals**-ზე გადასვლა.

**რატომ?**

1. **Zone.js ზედმეტია** — ის monkey-patch-ს აკეთებს ბრაუზერის ყველა ასინქრონულ API-ს, რაც ზრდის bundle-ის ზომას (~15-20KB)
2. **ზედმეტი შემოწმებები** — Zone.js-მა იცის რომ "რაღაც მოხდა", მაგრამ არ იცის "რა შეიცვალა", ამიტომ ყველაფერს ამოწმებს
3. **Debugging-ის სირთულე** — Zone.js ართულებს stack trace-ებს
4. **Third-party ბიბლიოთეკებთან კონფლიქტები** — ზოგჯერ Zone.js-ის monkey-patching კონფლიქტში შედის სხვა ბიბლიოთეკებთან

### Signals — ახალი მიდგომა

Zone.js-ის ნაცვლად Angular **Signals**-ს იყენებს — რეაქტიული პრიმიტივი, რომელმაც **ზუსტად იცის რა შეიცვალა და სად**.

```typescript
// ძველი მიდგომა (Zone.js)
export class OldComponent {
  count = 0;
  increment() {
    this.count++; // Zone.js ხედავს რომ ფუნქცია გამოიძახეს, ამოწმებს ყველაფერს
  }
}

// ახალი მიდგომა (Signals)
export class NewComponent {
  count = signal(0);
  increment() {
    this.count.update(v => v + 1); // Signal-მა ზუსტად იცის სად უნდა განაახლოს
  }
}
```

დეტალური ინფორმაცია Signals-ის შესახებ იხილეთ **[signals.md](./signals.md)** ფაილში.

---

## შეჯამება

| თემა | Default | OnPush |
|------|---------|--------|
| შემოწმების სიხშირე | ყოველ ციკლში | მხოლოდ საჭიროებისას |
| Performance | ნელი (დიდ აპებში) | სწრაფი |
| სირთულე | მარტივი | საშუალო |
| Immutability | არ მოითხოვს | მოითხოვს |
| რეკომენდებული | პატარა აპებისთვის | Production აპებისთვის |

**მთავარი რეკომენდაციები:**
1. Production აპლიკაციებში გამოიყენე **OnPush** სტრატეგია
2. გამოიყენე **async pipe** Observable-ებისთვის
3. იმუშავე **immutable** მონაცემებთან
4. გამოიყენე **pure pipes** template-ში ფუნქციების ნაცვლად
5. მძიმე ოპერაციები გაუშვი **runOutsideAngular**-ში
6. დაიწყე **Signals**-ის სწავლა — ეს არის Angular-ის მომავალი